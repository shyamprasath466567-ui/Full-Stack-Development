import { useId, useState } from 'react'
import { CATEGORIES, processCsvText, STATUSES } from './csvProcessor.js'
import './App.css'

const PREVIEW_LIMIT = 12

const issueDescription = (issue) => {
  if (issue.issue === 'required') return 'is required.'
  if (issue.issue === 'wrong_type') return 'must be text.'
  if (issue.issue === 'too_short') return 'is shorter than allowed.'
  if (issue.issue === 'too_long') return 'is longer than allowed.'
  if (issue.issue === 'unknown_field') return 'is not a supported column.'
  if (issue.issue === 'invalid_choice') {
    const values = issue.field === 'category' ? CATEGORIES : STATUSES
    return `must be ${values.join(', ')}.`
  }
  return issue.issue
}

function formatBytes(bytes) {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

function saveCsv(filename, content) {
  const blob = new Blob([content], { type: 'text/csv;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  document.body.append(link)
  link.click()
  link.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

function App() {
  const inputId = useId()
  const [file, setFile] = useState(null)
  const [result, setResult] = useState(null)
  const [error, setError] = useState('')
  const [isDragging, setIsDragging] = useState(false)
  const [isProcessing, setIsProcessing] = useState(false)
  const [filter, setFilter] = useState('all')

  const chooseFile = (nextFile) => {
    if (!nextFile) return
    setResult(null)
    setError('')
    setFilter('all')
    if (!nextFile.name.toLowerCase().endsWith('.csv')) {
      setFile(null)
      setError('Choose a .csv file to continue.')
      return
    }
    setFile(nextFile)
  }

  const handleDrop = (event) => {
    event.preventDefault()
    setIsDragging(false)
    chooseFile(event.dataTransfer.files[0])
  }

  const runAnalysis = async () => {
    if (!file) return
    setIsProcessing(true)
    setError('')
    setResult(null)
    try {
      const csvText = await file.text()
      setResult(processCsvText(csvText))
    } catch (caughtError) {
      setError(caughtError instanceof Error ? caughtError.message : 'The CSV could not be processed.')
    } finally {
      setIsProcessing(false)
    }
  }

  const reset = () => {
    setFile(null)
    setResult(null)
    setError('')
    setFilter('all')
  }

  const baseFilename = file?.name.replace(/\.csv$/i, '') || 'csv-export'
  const visibleRows = result?.rows.filter((row) =>
    filter === 'all' || (filter === 'accepted' ? row.issues.length === 0 : row.issues.length > 0),
  ) ?? []
  const previewRows = visibleRows.slice(0, PREVIEW_LIMIT)

  return (
    <div className="app-shell">
      <header className="topbar">
        <a className="brand" href="#" aria-label="Clearline CSV home" onClick={reset}>
          <span className="brand-mark" aria-hidden="true">
            <svg viewBox="0 0 32 32" fill="none">
              <path d="M7 5.5h11l7 7V26H7V5.5Z" />
              <path d="M18 5.5v7h7M11 17h10M11 21h7" />
              <path d="m20 23 2 2 4-5" />
            </svg>
          </span>
          <span>clearline<span className="brand-dot">.</span></span>
        </a>
        <div className="topbar-right">
          <span className="privacy-label"><span /> LOCAL &amp; PRIVATE</span>
          <button
            className="template-button"
            type="button"
            onClick={() => saveCsv('clearline-template.csv', 'title,description,owner,category,status\n')}
          >
            <svg viewBox="0 0 20 20" fill="none" aria-hidden="true">
              <path d="M10 3v9m0 0 3-3m-3 3L7 9M4 13v3h12v-3" />
            </svg>
            Get CSV template
          </button>
        </div>
      </header>

      <main>
        <section className="intro">
          <p className="eyebrow"><span className="eyebrow-line" /> A clearer way to clean your data</p>
          <h1>Know what happens<br />to <span>every row.</span></h1>
          <p className="intro-copy">
            Validate your tracker CSV and see exactly what passes, what needs attention,
            and why. Your file stays on this device.
          </p>
        </section>

        <section className="workspace-grid" aria-label="CSV upload and validation rules">
          <div className="upload-card">
            <div className="card-heading">
              <div>
                <span className="step-label">STEP 01 <span>·</span> YOUR FILE</span>
                <h2>Upload a CSV</h2>
              </div>
              <span className="file-format">.CSV</span>
            </div>

            <label
              className={`dropzone${isDragging ? ' is-dragging' : ''}${file ? ' has-file' : ''}`}
              htmlFor={inputId}
              onDragOver={(event) => { event.preventDefault(); setIsDragging(true) }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={handleDrop}
            >
              <input
                id={inputId}
                type="file"
                accept=".csv,text/csv"
                onChange={(event) => {
                  chooseFile(event.target.files[0])
                  event.target.value = ''
                }}
              />
              <span className="upload-icon" aria-hidden="true">
                {file ? (
                  <svg viewBox="0 0 24 24" fill="none">
                    <path d="M6 3.75h8l4 4V20.25H6V3.75Z" />
                    <path d="M14 3.75v4h4M9 12h6M9 15.5h6" />
                  </svg>
                ) : (
                  <svg viewBox="0 0 24 24" fill="none">
                    <path d="M12 16V4m0 0L8 8m4-4 4 4M5 15v4.25h14V15" />
                  </svg>
                )}
              </span>
              {file ? (
                <span className="selected-file">
                  <strong>{file.name}</strong>
                  <small>{formatBytes(file.size)} <span>·</span> Ready to inspect</small>
                </span>
              ) : (
                <span className="drop-copy">
                  <strong>Drop your CSV here</strong>
                  <small>or <span>browse files</span> from your device</small>
                </span>
              )}
              <span className="drop-footnote">{file ? 'Choose another file' : 'CSV files only · Nothing is uploaded'}</span>
            </label>

            {error && (
              <div className="error-banner" role="alert">
                <span aria-hidden="true">!</span>
                <div><strong>We couldn’t process this file</strong><p>{error}</p></div>
              </div>
            )}

            <div className="upload-actions">
              <button
                className="primary-button"
                type="button"
                disabled={!file || isProcessing}
                onClick={runAnalysis}
              >
                {isProcessing ? 'Reading and checking…' : 'Inspect my CSV'}
                {!isProcessing && <span aria-hidden="true">↗</span>}
              </button>
              {file && (
                <button className="text-button" type="button" onClick={reset}>Clear file</button>
              )}
            </div>
            <p className="privacy-note">
              <svg viewBox="0 0 16 16" fill="none" aria-hidden="true">
                <rect x="3.25" y="7" width="9.5" height="7" rx="1.5" />
                <path d="M5.5 7V5a2.5 2.5 0 0 1 5 0v2" />
              </svg>
              Processing runs in your browser. Your CSV is never sent to a server.
            </p>
          </div>

          <aside className="rules-card">
            <div className="rules-title">
              <span className="rules-icon" aria-hidden="true">
                <svg viewBox="0 0 24 24" fill="none">
                  <path d="m5 12 4 4L19 6" />
                  <path d="M21 12a9 9 0 1 1-2.64-6.36" />
                </svg>
              </span>
              <div>
                <span className="step-label">THE RULES, UP FRONT</span>
                <h2>What the code checks</h2>
              </div>
            </div>
            <ul className="rule-list">
              <li><span className="rule-number">01</span><span><strong>CSV structure</strong><small>One header row, consistent columns, valid quotes.</small></span></li>
              <li><span className="rule-number">02</span><span><strong>Required fields</strong><small>Title (3–120 chars), owner (1–80 chars).</small></span></li>
              <li><span className="rule-number">03</span><span><strong>Required category</strong><small>Choose one: {CATEGORIES.join(', ')}.</small></span></li>
              <li><span className="rule-number">04</span><span><strong>Status &amp; description</strong><small>Description may be empty (max 2,000 chars). Missing status column defaults to “new”; an empty status cell is rejected.</small></span></li>
              <li><span className="rule-number">05</span><span><strong>No surprise columns</strong><small>Unknown columns are flagged for review.</small></span></li>
            </ul>
            <p className="rules-footnote">A malformed CSV stops the run. A bad value rejects only that row.</p>
          </aside>
        </section>

        {result && (
          <section className="results-section" aria-live="polite">
            <div className="results-heading">
              <div>
                <p className="eyebrow"><span className="eyebrow-line" /> STEP 02 · THE RESULTS</p>
                <h2>Your rows, accounted for.</h2>
                <p className="results-subtitle">
                  Checked {result.rows.length} {result.rows.length === 1 ? 'data row' : 'data rows'} in <strong>{file.name}</strong>.
                </p>
              </div>
              <span className={`result-state${result.rejectedCount === 0 ? ' all-clear' : ''}`}>
                <span /> {result.rejectedCount === 0 ? 'All rows passed' : 'Review needed'}
              </span>
            </div>

            <div className="summary-grid">
              <article className="summary-card total-card">
                <span className="summary-label">TOTAL ROWS</span>
                <strong>{result.rows.length}</strong>
                <small>CSV records inspected</small>
              </article>
              <article className="summary-card accepted-card">
                <span className="summary-label">READY TO USE</span>
                <strong>{result.acceptedCount}</strong>
                <small>Passed every check</small>
              </article>
              <article className="summary-card rejected-card">
                <span className="summary-label">NEEDS ATTENTION</span>
                <strong>{result.rejectedCount}</strong>
                <small>See row-by-row reasons below</small>
              </article>
              <article className="summary-card columns-card">
                <span className="summary-label">COLUMNS FOUND</span>
                <strong>{result.headers.length}</strong>
                <small>{result.headers.join(', ')}</small>
              </article>
            </div>

            <div className="process-receipt">
              <div className="receipt-heading">
                <span className="receipt-check" aria-hidden="true">✓</span>
                <div><strong>Processing receipt</strong><small>What the parser did with this file</small></div>
              </div>
              <ol>
                <li><span>File opened locally</span><strong>{formatBytes(file.size)}</strong></li>
                <li><span>CSV format and row widths checked</span><strong>Passed</strong></li>
                <li><span>Every row checked against the rules above</span><strong>{result.rows.length} checked</strong></li>
                <li><span>Rows separated for export</span><strong>{result.acceptedCount} clean · {result.rejectedCount} flagged</strong></li>
              </ol>
            </div>

            <div className="review-panel">
              <div className="review-heading">
                <div>
                  <span className="step-label">ROW-BY-ROW REVIEW</span>
                  <h3>See every decision</h3>
                </div>
                <div className="filter-tabs" role="group" aria-label="Filter reviewed rows">
                  {[
                    ['all', `All ${result.rows.length}`],
                    ['accepted', `Ready ${result.acceptedCount}`],
                    ['rejected', `Flagged ${result.rejectedCount}`],
                  ].map(([value, label]) => (
                    <button
                      key={value}
                      type="button"
                      className={filter === value ? 'active' : ''}
                      aria-pressed={filter === value}
                      onClick={() => setFilter(value)}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              {previewRows.length ? (
                <>
                  <div className="table-scroll">
                    <table>
                      <thead>
                        <tr>
                          <th>LINE</th>
                          <th>TITLE</th>
                          <th>OWNER</th>
                          <th>CATEGORY</th>
                          <th>STATUS</th>
                          <th>RESULT &amp; REASON</th>
                        </tr>
                      </thead>
                      <tbody>
                        {previewRows.map((row) => {
                          const valid = row.issues.length === 0
                          return (
                            <tr key={row.line}>
                              <td className="line-number">{row.line}</td>
                              <td className="title-cell">{row.record.title || '—'}</td>
                              <td>{row.record.owner || '—'}</td>
                              <td>{row.record.category || '—'}</td>
                              <td>{row.record.status || '—'}</td>
                              <td>
                                {valid ? (
                                  <span className="row-status good"><span /> Accepted</span>
                                ) : (
                                  <span className="issue-list">
                                    {row.issues.map((issue, index) => (
                                      <span key={`${issue.field}-${issue.issue}-${index}`}>
                                        <b>{issue.field || 'record'}</b> {issueDescription(issue)}
                                      </span>
                                    ))}
                                  </span>
                                )}
                              </td>
                            </tr>
                          )
                        })}
                      </tbody>
                    </table>
                  </div>
                  {visibleRows.length > PREVIEW_LIMIT && (
                    <p className="table-note">
                      Showing {PREVIEW_LIMIT} of {visibleRows.length} rows here. All {result.rows.length} rows were processed and are included in the exports.
                    </p>
                  )}
                </>
              ) : (
                <p className="empty-filter">No rows match this filter.</p>
              )}
            </div>

            <div className="export-bar">
              <div>
                <span className="export-icon" aria-hidden="true">
                  <svg viewBox="0 0 22 22" fill="none">
                    <path d="M5 3.75h8l4 4v10.5H5V3.75Z" />
                    <path d="M13 3.75v4h4M8 12h6M8 15h6" />
                  </svg>
                </span>
                <div><strong>Your files are ready</strong><small>Downloads are generated here in your browser.</small></div>
              </div>
              <div className="export-actions">
                <button
                  type="button"
                  className="export-primary"
                  onClick={() => saveCsv(`${baseFilename}.clean.csv`, result.acceptedCsv)}
                >
                  Download clean CSV <span>↓</span>
                </button>
                <button
                  type="button"
                  className="export-secondary"
                  disabled={result.rejectedCount === 0}
                  onClick={() => saveCsv(`${baseFilename}.review.csv`, result.rejectedCsv)}
                >
                  Download review CSV <span>↓</span>
                </button>
              </div>
            </div>

            {result.categories.length > 0 && (
              <div className="category-summary">
                <span className="step-label">ACCEPTED ROWS · CATEGORY BREAKDOWN</span>
                <div className="category-chips">
                  {result.categories.map(({ key, count }) => (
                    <span key={key}><i />{key}<strong>{count}</strong></span>
                  ))}
                </div>
              </div>
            )}
          </section>
        )}
      </main>

      <footer className="footer">
        <span><span className="footer-mark">c.</span> clearline CSV</span>
        <span>Local by design. Transparent by default.</span>
      </footer>
    </div>
  )
}

export default App
