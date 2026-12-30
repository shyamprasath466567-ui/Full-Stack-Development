const FIELDS = ['title', 'description', 'owner', 'category', 'status']
export const CATEGORIES = ['hardware', 'software', 'access', 'other']
export const STATUSES = ['new', 'in_review', 'approved', 'fulfilled', 'rejected']

export class AppError extends Error {
  constructor(message, code = 'app_error', options) {
    super(message, options)
    this.name = new.target.name
    this.code = code
  }
}

export class ParseError extends AppError {
  constructor(message, line) {
    super(`Line ${line}: ${message}`, 'parse_error')
    this.line = line
  }
}

export class ValidationError extends AppError {
  constructor(issues) {
    super(issues.map((issue) => `${issue.field || 'record'}: ${issue.issue}`).join('; '), 'validation_error')
    this.issues = issues
  }
}

export class SourceError extends AppError {
  constructor(message, cause) {
    super(message, 'source_error', cause === undefined ? undefined : { cause })
  }
}

function splitRows(input) {
  const text = input.replace(/^\uFEFF/, '')
  const rows = []
  let fields = [], field = ''
  let quoted = false, wasQuoted = false
  let line = 1, startLine = 1, quoteLine = 1, start = 0

  const endField = () => { fields.push(field); field = '' }
  const endRow = (end) => {
    const raw = text.slice(start, end)
    if (raw.trim() !== '') { endField(); rows.push({ fields, line: startLine, raw }) }
    fields = []; field = ''; wasQuoted = false
  }

  for (let i = 0; i < text.length; i++) {
    const c = text[i]
    const newline = c === '\n' || (c === '\r' && text[i + 1] === '\n')
    if (quoted) {
      if (c === '"' && text[i + 1] === '"') { field += '"'; i++ }
      else if (c === '"') quoted = false
      else { field += c; if (c === '\n') line++ }
    } else if (c === ',') {
      endField(); wasQuoted = false
    } else if (newline) {
      endRow(i)
      if (c === '\r') i++
      line++; startLine = line; start = i + 1
    } else if (wasQuoted) {
      throw new ParseError('Text after a closing quote', line)
    } else if (c === '"') {
      if (field !== '') throw new ParseError('Quote in the middle of an unquoted field', line)
      quoted = wasQuoted = true; quoteLine = line
    } else {
      field += c
    }
  }
  if (quoted) throw new ParseError('Unterminated quoted field', quoteLine)
  if (start < text.length) endRow(text.length)
  return rows
}

export function readTable(text) {
  const [head, ...rows] = splitRows(text)
  if (!head) throw new ParseError('No header row', 1)
  const header = head.fields
  if (new Set(header).size !== header.length) throw new ParseError('Duplicate header name', head.line)
  for (const row of rows) {
    if (row.fields.length !== header.length) {
      throw new ParseError(`Expected ${header.length} fields, got ${row.fields.length}`, row.line)
    }
    row.object = Object.fromEntries(header.map((name, index) => [name, row.fields[index]]))
  }
  return { head, rows }
}

export function parseRecords(text) {
  return readTable(text).rows.map((row) => row.object)
}

export function validateRecord(raw) {
  if (raw === null || typeof raw !== 'object' || Array.isArray(raw)) {
    throw new ValidationError([{ field: '', issue: 'wrong_type' }])
  }
  const issues = []
  const add = (field, issue) => issues.push({ field, issue })

  const text = (field, min, max, fallback) => {
    const value = raw[field] === undefined ? fallback : raw[field]
    if (value === undefined) return add(field, 'required')
    if (typeof value !== 'string') return add(field, 'wrong_type')
    const trimmed = value.trim()
    const length = [...trimmed].length
    if (length < min) add(field, length === 0 ? 'required' : 'too_short')
    else if (length > max) add(field, 'too_long')
    return trimmed
  }
  const choice = (field, choices, fallback) => {
    const value = raw[field] === undefined ? fallback : raw[field]
    if (value === undefined) add(field, 'required')
    else if (typeof value !== 'string') add(field, 'wrong_type')
    else if (!choices.includes(value)) add(field, 'invalid_choice')
    return value
  }

  const record = {
    title: text('title', 3, 120),
    description: text('description', 0, 2000, ''),
    owner: text('owner', 1, 80),
    category: choice('category', CATEGORIES),
    status: choice('status', STATUSES, 'new'),
  }
  for (const key of Object.keys(raw)) if (!FIELDS.includes(key)) add(key, 'unknown_field')
  if (issues.length) throw new ValidationError(issues)
  return record
}

function byCodePoint(a, b) {
  const x = [...a], y = [...b]
  for (let i = 0; i < Math.min(x.length, y.length); i++) {
    const diff = x[i].codePointAt(0) - y[i].codePointAt(0)
    if (diff) return diff
  }
  return x.length - y.length
}

export function aggregateBy(records, key) {
  const counts = new Map()
  for (const record of records) counts.set(record[key], (counts.get(record[key]) ?? 0) + 1)
  return [...counts]
    .map(([value, count]) => ({ key: value, count }))
    .sort((a, b) => b.count - a.count || byCodePoint(a.key, b.key))
}

async function attemptSource(source, timeoutMs) {
  const result = (async () => source())()
  if (timeoutMs === undefined) return result
  let timer
  const timeout = new Promise((_, reject) => {
    timer = setTimeout(() => reject(new SourceError(`Timed out after ${timeoutMs} ms`)), timeoutMs)
  })
  try {
    return await Promise.race([result, timeout])
  } finally {
    clearTimeout(timer)
  }
}

async function readSource(source, retries, timeoutMs) {
  let cause
  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      return await attemptSource(source, timeoutMs)
    } catch (error) {
      cause = error
    }
  }
  throw new SourceError(`Source failed after ${retries + 1} attempt(s)`, cause)
}

export function validateRows(rows) {
  const records = [], rejected = []
  for (const row of rows) {
    try {
      records.push(validateRecord(row.object))
    } catch (error) {
      if (!(error instanceof ValidationError)) throw error
      rejected.push({ line: row.line, issues: error.issues })
    }
  }
  return { records, rejected }
}

export async function loadRecords(source, { retries = 0, timeoutMs } = {}) {
  return validateRows(readTable(await readSource(source, retries, timeoutMs)).rows)
}

export const toCSV = (values) =>
  values.map((value) => (/[",\r\n]/.test(value) ? `"${value.replace(/"/g, '""')}"` : value)).join(',')

export function processCsvText(text) {
  const { head, rows } = readTable(text)
  const analyzed = rows.map((row) => {
    try {
      return { line: row.line, raw: row.raw, record: validateRecord(row.object), issues: [] }
    } catch (error) {
      if (!(error instanceof ValidationError)) throw error
      return { line: row.line, raw: row.raw, record: row.object, issues: error.issues }
    }
  })
  const accepted = analyzed.filter((row) => row.issues.length === 0)
  const rejected = analyzed.filter((row) => row.issues.length > 0)
  const reasonByLine = new Map(rejected.map((row) => [row.line, new ValidationError(row.issues).message]))
  const acceptedCsv = [head.raw, ...accepted.map((row) => row.raw)].join('\n') + '\n'
  const rejectedCsv = [
    'line,reason,original_row',
    ...rejected.map((row) => toCSV([String(row.line), reasonByLine.get(row.line), row.raw])),
  ].join('\n') + '\n'

  return {
    headers: head.fields,
    rows: analyzed,
    acceptedCsv,
    rejectedCsv,
    acceptedCount: accepted.length,
    rejectedCount: rejected.length,
    categories: aggregateBy(accepted.map((row) => row.record), 'category'),
    statuses: aggregateBy(accepted.map((row) => row.record), 'status'),
  }
}
