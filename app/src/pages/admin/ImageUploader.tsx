import { useState } from 'react'
import { adminUploadImage } from '../../lib/api'
import { useAdmin } from './AdminContext'

export default function ImageUploader({ images, onChange }: { images: string[]; onChange: (images: string[]) => void }) {
  const { token } = useAdmin()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const upload = async (file?: File) => {
    if (!file || !token) return
    setBusy(true)
    setError('')
    try {
      const { url } = await adminUploadImage(token, file)
      onChange([...images, url])
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Upload failed')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div>
      <div className="admin-thumbs" style={{ marginBottom: 10 }}>
        {images.map(src => (
          <figure key={src}>
            <img src={src} alt="" />
            <button type="button" onClick={() => onChange(images.filter(x => x !== src))} aria-label="Remove image">×</button>
          </figure>
        ))}
        {!images.length && <span className="hint">No images yet.</span>}
      </div>
      <label className="btn ghost" style={{ cursor: 'pointer' }}>
        {busy ? 'Uploading…' : 'Upload image'}
        <input
          type="file"
          accept="image/jpeg,image/png,image/webp"
          hidden
          onChange={e => { void upload(e.target.files?.[0]); e.target.value = '' }}
        />
      </label>
      <div className="hint" style={{ marginTop: 6 }}>JPEG, PNG or WebP, up to 5 MB. First image is the card photo.</div>
      {error && <div className="err" role="alert">{error}</div>}
    </div>
  )
}
