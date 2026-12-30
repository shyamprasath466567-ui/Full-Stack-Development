#!/usr/bin/env node
import { access, readFile, writeFile } from 'node:fs/promises'
import { realpathSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import {
  AppError,
  ValidationError,
  readTable,
  toCSV,
  validateRows,
} from './src/csvProcessor.js'

export {
  aggregateBy,
  AppError,
  loadRecords,
  parseRecords,
  ParseError,
  processCsvText,
  SourceError,
  validateRecord,
  ValidationError,
} from './src/csvProcessor.js'

async function main(input) {
  if (!input) throw new AppError('Usage: node tracker.mjs input.csv', 'usage_error')
  const { head, rows } = readTable(await readFile(input, 'utf8'))
  const { rejected } = validateRows(rows)
  const reasons = new Map(rejected.map((row) => [row.line, new ValidationError(row.issues).message]))

  const good = [head.raw]
  const bad = ['line,reason,original_row']
  for (const row of rows) {
    if (reasons.has(row.line)) bad.push(toCSV([String(row.line), reasons.get(row.line), row.raw]))
    else good.push(row.raw)
  }

  const { dir, name } = path.parse(input)
  const outputs = [
    [path.join(dir, `${name}.good.csv`), good],
    [path.join(dir, `${name}.rejected.csv`), bad],
  ]
  for (const [file] of outputs) {
    if (await access(file).then(() => true, () => false)) {
      throw new AppError(`${file} already exists. Move or rename it first.`, 'file_exists')
    }
  }
  for (const [file, lines] of outputs) await writeFile(file, lines.join('\n') + '\n', { flag: 'wx' })
  console.log(`Kept ${good.length - 1}, rejected ${bad.length - 1}.`)
}

if (process.argv[1] && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main(process.argv[2]).catch((error) => { console.error(error.message); process.exitCode = 1 })
}
