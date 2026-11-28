import { useState } from 'react'
import { adminExportCsv, adminImportCsv, type ImportPreview } from '../../lib/api'
import { useAdmin } from './AdminContext'
import FileField from './FileField'

const ACTION_LABEL: Record<string, string> = { create: 'New', update: 'Update', skip: 'Skipped', error: 'Error' }

export default function CsvUpload({ onImported }: { onImported: () => void }) {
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

  const download = async () => {
    if (!token) return
    try {
      const csv = await adminExportCsv(token)
      const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }))
      const link = document.createElement('a')
      link.href = url
      link.download = 'bubu-products.csv'
      link.click()
      URL.revokeObjectURL(url)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Export failed')
    }
  }

  return (
    <div className="panel" style={{ marginTop: 18 }}>
      <div className="admin-bar">
        <h3 style={{ margin: 0 }}>CSV upload</h3>
        <button className="btn ghost" type="button" onClick={download}>Export all products</button>
      </div>
      <p className="hint" style={{ marginTop: 0 }}>
        Columns: slug, name_en, name_ar, description_en, description_ar, category, flavour, mascot, color,
        ingredients_en, ingredients_ar, allergen_en, allergen_ar, tags, packs, stock, best, active,
        image1 to image4, nutrition_energy to nutrition_salt, storage_en, storage_ar.
        Packs use key:units:priceAED:size:compareAtAED, separated by |. Blank cells keep the current value.
      </p>
      <div className="admin-actions" style={{ alignItems: 'center', marginBottom: 10 }}>
        <FileField
          id="csv-file"
          accept=".csv,text/csv"
          file={file}
          onChange={next => { setFile(next); setPreview(null); setDone(''); setError('') }}
        />
        <button className="btn ghost" type="button" disabled={!file || busy} onClick={() => run(false)}>
          {busy ? 'Checking…' : 'Preview'}
        </button>
        {preview && !preview.counts.error && (
          <button className="btn primary" type="button" disabled={busy || !file} onClick={() => run(true)}>
            {busy ? 'Importing…' : `Confirm import (${preview.counts.create + preview.counts.update})`}
          </button>
        )}
      </div>
      {error && <div className="err" role="alert">{error}</div>}
      {done && <div className="ok" role="status">{done}</div>}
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
    </div>
  )
}
