export default function Field({ id, label, error, hint, optional, half, options, area, value, onChange, wide, auto, children, ...rest }) {
  const props = {
    id, name: id, value,
    onChange: (e) => onChange(e.target.value),
    'aria-invalid': error ? true : undefined,
    'aria-describedby': [error && `${id}-error`, hint && `${id}-hint`].filter(Boolean).join(' ') || undefined,
    'aria-required': !optional,
    enterKeyHint: 'next',
    ...rest,
  }
  return (
    <div className={`field box${wide ? ' wide' : ''}${half ? ' half' : ''}`}>
      <label htmlFor={id}>{label}{!optional && <span className="star" aria-hidden="true">{'\u00a0*'}</span>}</label>
      {options ? (
        <select {...props}>
          <option value="">Select</option>
          {options.map((o) => <option key={o}>{o}</option>)}
        </select>
      ) : area ? <textarea rows={4} {...props} /> : <input type="text" {...props} />}
      {children}
      {hint && <p className="hint" id={`${id}-hint`}>{hint}</p>}
      {auto && !error && <p className="from-resume">From your resume. Please check.</p>}
      {error && <p className="error" id={`${id}-error`}>{error}</p>}
    </div>
  )
}

export function YesNo({ id, label, options = ['Yes', 'No'], hint, error, value, onChange, auto }) {
  return (
    <fieldset className="field wide yes-no" aria-describedby={[error && `${id}-error`, hint && `${id}-hint`].filter(Boolean).join(' ') || undefined}>
      <legend>{label}<span className="star" aria-hidden="true">{'\u00a0*'}</span></legend>
      {hint && <p className="hint" id={`${id}-hint`}>{hint}</p>}
      <div>
        {options.map((v) => (
          <label key={v}>{v}<input type="radio" id={`${id}-${v}`} name={id} checked={value === v} aria-invalid={error ? true : undefined} onChange={() => onChange(v)} /></label>
        ))}
      </div>
      {auto && !error && <p className="from-resume">From your resume. Please check.</p>}
      {error && <p className="error" id={`${id}-error`}>{error}</p>}
    </fieldset>
  )
}
