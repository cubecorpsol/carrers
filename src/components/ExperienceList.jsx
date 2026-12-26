import { newId } from '../lib/id.js'
import Field from './Field.jsx'
import { MAX_EXPERIENCE } from '../config.js'

export const emptyExperience = () => ({ key: newId(), company: '', role: '', fromYear: '', toYear: '', current: false, work: '' })

export default function ExperienceList({ rows, errors, onChange }) {
  const set = (i, name, value) => onChange(rows.map((r, n) => (n === i ? { ...r, [name]: value } : r)), `experience.${i}.${name}`)
  const add = () => {
    onChange([...rows, emptyExperience()])
    setTimeout(() => document.getElementById(`experience.${rows.length}.company`)?.focus())
  }
  return (
    <>
      {rows.map((r, i) => {
        const p = (name) => ({ id: `experience.${i}.${name}`, value: r[name], error: errors[`experience.${i}.${name}`], onChange: (v) => set(i, name, v) })
        return (
          <div className="record" key={r.key} role="group" aria-label={`Job ${i + 1}`}>
            <div className="record-head">
              <h6>{i === 0 ? 'Latest job' : `Job ${i + 1}`}</h6>
              {rows.length > 1 && <button type="button" className="text-link" aria-label={`Remove job ${i + 1}`} onClick={() => onChange(rows.filter((_, n) => n !== i), 'experience')}>Remove</button>}
            </div>
            <div className="grid">
              <Field label="Company name" maxLength={160} {...p('company')} />
              <Field label="Job title" maxLength={120} {...p('role')} />
              <Field half label="From year" inputMode="numeric" maxLength={4} placeholder="YYYY" {...p('fromYear')} />
              {!r.current && <Field half label="To year" inputMode="numeric" maxLength={4} placeholder="YYYY" {...p('toYear')} />}
              <label className="check wide"><input type="checkbox" checked={r.current} onChange={(e) => set(i, 'current', e.target.checked)} />I work here now</label>
              <Field label="What did you work on?" wide area rows={3} optional maxLength={500} {...p('work')} />
            </div>
          </div>
        )
      })}
      {errors.experience && <p className="error">{errors.experience}</p>}
      {rows.length < MAX_EXPERIENCE && <button type="button" className="button plain" onClick={add}>Add experience</button>}
    </>
  )
}
