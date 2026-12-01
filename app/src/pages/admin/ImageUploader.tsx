import { useState } from 'react'
import { adminUploadImage } from '../../lib/api'
import { useAdmin } from './AdminContext'

export default function ImageUploader({ images, onChange }: { images: string[]; onChange: (images: string[]) => void }) {
  const { token } = useAdmin()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [dropActive, setDropActive] = useState(false)
  const [draggedIndex, setDraggedIndex] = useState<number | null>(null)

  const uploadFiles = async (files: FileList | File[] | null) => {
    const list = Array.from(files ?? [])
    if (!list.length || !token) return
    setBusy(true)
    setError('')
    const uploaded: string[] = []
    const failed: string[] = []
    for (const file of list) {
      try {
        const { url } = await adminUploadImage(token, file)
        uploaded.push(url)
      } catch (err) {
        failed.push(`${file.name}: ${err instanceof Error ? err.message : 'Upload failed'}`)
      }
    }
    if (uploaded.length) onChange([...images, ...uploaded])
    if (failed.length) setError(failed.join(' · '))
    setBusy(false)
  }

  const move = (from: number, to: number) => {
    if (from === to) return
    const next = [...images]
    const [item] = next.splice(from, 1)
    next.splice(to, 0, item)
    onChange(next)
  }

  return (
    <div>
      <div
        className="admin-thumbs"
        style={{ marginBottom: 10, padding: 8, borderRadius: 10, border: dropActive ? '2px dashed var(--leaf)' : '2px dashed transparent' }}
        onDragOver={e => { e.preventDefault(); setDropActive(true) }}
        onDragLeave={() => setDropActive(false)}
        onDrop={e => {
          e.preventDefault()
          setDropActive(false)
          if (e.dataTransfer.files?.length) void uploadFiles(e.dataTransfer.files)
        }}
      >
        {images.map((src, i) => (
          <figure
            key={src}
            draggable
            onDragStart={() => setDraggedIndex(i)}
            onDragOver={e => e.preventDefault()}
            onDrop={e => {
              e.preventDefault()
              if (draggedIndex !== null) move(draggedIndex, i)
              setDraggedIndex(null)
            }}
            onDragEnd={() => setDraggedIndex(null)}
            style={{ opacity: draggedIndex === i ? 0.4 : 1, cursor: 'grab' }}
          >
            <img src={src} alt="" />
            <button type="button" onClick={() => onChange(images.filter(x => x !== src))} aria-label="Remove image">×</button>
          </figure>
        ))}
        {!images.length && <span className="hint">No images yet. Drag and drop files here, or use the button below.</span>}
      </div>
      <label className="btn ghost" style={{ cursor: 'pointer' }}>
        {busy ? 'Uploading…' : 'Upload image'}
        <input
          type="file"
          accept="image/jpeg,image/png,image/webp"
          multiple
          hidden
          onChange={e => { void uploadFiles(e.target.files); e.target.value = '' }}
        />
      </label>
      <div className="hint" style={{ marginTop: 6 }}>
        JPEG, PNG or WebP, up to 5 MB each. Drag images to reorder - the first one is the card photo.
      </div>
      {error && <div className="err" role="alert">{error}</div>}
    </div>
  )
}
