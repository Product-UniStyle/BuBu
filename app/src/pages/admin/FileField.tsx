type FileFieldProps = {
  id: string
  accept?: string
  file: File | null
  onChange: (file: File | null) => void
}

export default function FileField({ id, accept, file, onChange }: FileFieldProps) {
  return (
    <div className="filefield">
      <input
        id={id}
        type="file"
        accept={accept}
        hidden
        onChange={e => {
          onChange(e.target.files?.[0] ?? null)
          e.target.value = ''
        }}
      />
      <label className="btn ghost filefield-pick" htmlFor={id}>
        {file ? 'Change file' : 'Choose file'}
      </label>
      <span className={`filefield-name${file ? '' : ' empty'}`} title={file?.name}>
        {file ? file.name : 'No file chosen'}
      </span>
      {file && (
        <button type="button" className="filefield-clear" onClick={() => onChange(null)} aria-label="Remove chosen file">
          ×
        </button>
      )}
    </div>
  )
}
