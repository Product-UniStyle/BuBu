import { useState } from 'react'
import { adminImportCsv, adminTemplateCsv, type ImportPreview } from '../../lib/api'
import AdminDialog from './AdminDialog'
import { useAdmin } from './AdminContext'
import FileField from './FileField'

const ACTION_LABEL: Record<string, string> = { create: 'New', update: 'Update', skip: 'Skipped', error: 'Error' }

export default function CsvUpload({ onImported, onClose }: { onImported: () => void; onClose: () => void }) {
  const { token } = useAdmin()
  const [file, setFile] = useState<File | null>(null)
  const [preview, setPreview] = useState<ImportPreview | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [done, setDone] = useState('')

  const run = async (write: boolean) => {
    if (!file || !token) return
    setBusy(true)
    setError('')
    setDone('')
    try {
      const res = await adminImportCsv(token, file, write, write ? preview?.stockSnapshots : undefined)
      setPreview(res)
      if (write) {
        setDone(`Imported: ${res.written} row${res.written === 1 ? '' : 's'} written, ${res.stockChanges} stock change${res.stockChanges === 1 ? '' : 's'}.`)
        setFile(null)
        onImported()
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Import failed')
    } finally {
      setBusy(false)
    }
  }

  const downloadTemplate = async () => {
    if (!token) return
    setError('')
    try {
      const blob = await adminTemplateCsv(token)
      const url = URL.createObjectURL(new Blob([blob], { type: 'text/csv;charset=utf-8' }))
      const link = document.createElement('a')
      link.href = url
      link.download = 'bubu-products-template.csv'
      link.click()
      URL.revokeObjectURL(url)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not download the template')
    }
  }

  // A chosen file that has not been imported yet counts as unsaved work.
  return (
    <AdminDialog
      title="Import CSV"
      onClose={onClose}
      dirty={!!file}
      busy={busy}
      error={error}
      cancelLabel="Close"
    >
      <ol className="csv-steps">
        <li>
          <span className="csv-num" aria-hidden="true">1</span>
          <div className="csv-text">
            <b>Get the template</b>
            <span>Every column, with one example product.</span>
          </div>
          <button className="btn ghost" type="button" onClick={downloadTemplate}>Download</button>
        </li>
        <li>
          <span className="csv-num" aria-hidden="true">2</span>
          <div className="csv-text">
            <b>Upload your file</b>
            <span>Nothing is saved until you confirm.</span>
          </div>
          <div className="csv-upload">
            <FileField
              id="csv-file"
              accept=".csv,text/csv"
              file={file}
              onChange={next => { setFile(next); setPreview(null); setDone(''); setError('') }}
            />
            <button className="btn primary" type="button" disabled={!file || busy} onClick={() => run(false)}>
              {busy && !preview ? 'Checking…' : 'Preview'}
            </button>
          </div>
        </li>
      </ol>
      {preview && !preview.counts.error && (
        <div className="csv-confirm">
          <button className="btn green" type="button" disabled={busy || !file} onClick={() => run(true)}>
            {busy ? 'Importing…' : `Confirm import (${preview.counts.create + preview.counts.update})`}
          </button>
        </div>
      )}
      {done && <div className="ok" role="status">{done}</div>}
      {preview?.newCategories?.length ? (
        <p className="hint">
          <b>New categories{done ? ' added' : ' this import will add'}:</b> {preview.newCategories.map(c => c.name).join(', ')}.
          {' '}They show in the store straight away. Add Arabic names and pictures on the Categories page.
        </p>
      ) : null}
      {preview && (
        <>
          <p className="hint">
            {preview.counts.create} new · {preview.counts.update} updated · {preview.counts.skip} skipped · {preview.counts.error} errors
          </p>
          <div className="admin-scroll">
            <table className="admin-table">
              <thead><tr><th>Line</th><th>Slug</th><th>Action</th><th>Reason</th><th>Changes</th></tr></thead>
              <tbody>
                {preview.rows.map((row, i) => (
                  <tr key={`${row.line}-${row.slug}-${i}`}>
                    <td className="num">{row.line}</td>
                    <td>{row.slug || '—'}</td>
                    <td>
                      <span className={row.action === 'error' ? 'admin-pill warn' : row.action === 'skip' ? 'admin-pill off' : 'admin-pill'}>
                        {ACTION_LABEL[row.action]}
                      </span>
                    </td>
                    <td>{row.reason || '—'}</td>
                    <td className="admin-note">{row.changes.join(', ') || '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </AdminDialog>
  )
}
