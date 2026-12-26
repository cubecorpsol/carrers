import { useState } from 'react'

const size = (n) => (n > 1048576 ? `${(n / 1048576).toFixed(1)} MB` : `${Math.ceil(n / 1024)} KB`)

export default function ResumeUpload({ file, error, onFile }) {
  const [over, setOver] = useState(false)
  return (
    <>
      <div
        className={`upload${over ? ' over' : ''}`}
        onDragOver={(e) => { e.preventDefault(); setOver(true) }}
        onDragLeave={() => setOver(false)}
        onDrop={(e) => { e.preventDefault(); setOver(false); if (e.dataTransfer.files[0]) onFile(e.dataTransfer.files[0]) }}
      >
        <p>
          <strong>{file ? file.name : 'Drop your resume here, or choose a file'}</strong>
          <span id="resume-hint">{file ? size(file.size) : 'PDF, DOC or DOCX file'}</span>
        </p>
        <input
          id="resume" type="file" className="sr" accept=".pdf,.doc,.docx" aria-label="Upload resume"
          aria-invalid={error ? true : undefined} aria-describedby={`resume-hint${error ? ' resume-error' : ''}`}
          onChange={(e) => { if (e.target.files[0]) onFile(e.target.files[0]); e.target.value = '' }}
        />
        <label htmlFor="resume" className="button plain">{file ? 'Replace file' : 'Choose file'}</label>
      </div>
      <p className="limit">Maximum file size: <strong>5 MB</strong></p>
      {error && <p className="error" id="resume-error">{error}</p>}
    </>
  )
}
