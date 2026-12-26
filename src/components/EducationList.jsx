import { newId } from '../lib/id.js'
import Field from './Field.jsx'
import { MAX_EDUCATION } from '../config.js'

export const emptyEducation = () => ({
  key: newId(), institution: '', qualification: '', specialization: '', fromYear: '', toYear: '', score: '', scoreType: 'Percentage',
})

export default function EducationList({ rows, errors, onChange, needsBranch }) {
  const set = (i, name, value) => onChange(rows.map((r, n) => (n === i ? { ...r, [name]: value } : r)), `education.${i}.${name}`)
  const add = () => {
    const row = emptyEducation()
    onChange([...rows, row])
    setTimeout(() => document.getElementById(`education.${rows.length}.institution`)?.focus())
  }
  return (
    <>
      {rows.map((r, i) => {
        const p = (name) => ({ id: `education.${i}.${name}`, value: r[name], error: errors[`education.${i}.${name}`], onChange: (v) => set(i, name, v) })
        return (
          <div className="record" key={r.key} role="group" aria-label={`Education record ${i + 1}`}>
            <div className="record-head">
              <h6>{i === 0 ? 'Latest qualification' : `Qualification ${i + 1}`}</h6>
              {rows.length > 1 && (
                <button type="button" className="text-link" aria-label={`Remove education record ${i + 1}`} onClick={() => onChange(rows.filter((_, n) => n !== i), 'education')}>Remove</button>
              )}
            </div>
            <div className="grid">
              <Field label="College or school name" wide maxLength={160} {...p('institution')} />
              <Field label="Degree or course" placeholder="Such as B.E., Diploma, HSC" maxLength={80} {...p('qualification')} />
              <Field label="Department or specialization" optional={!(i === 0 && needsBranch)} maxLength={120} {...p('specialization')} />
              <Field half label="From year" inputMode="numeric" maxLength={4} placeholder="YYYY" {...p('fromYear')} />
              <Field half label="To year" inputMode="numeric" maxLength={4} placeholder="YYYY" {...p('toYear')} />
              <Field label={r.scoreType === 'CGPA' ? 'CGPA (out of 10)' : 'Percentage'} inputMode="decimal" maxLength={6} {...p('score')} />
              <fieldset className="field choice">
                <legend>Marks given as</legend>
                {['Percentage', 'CGPA'].map((t) => (
                  <label key={t}><input type="radio" name={`scoreType-${r.key}`} checked={r.scoreType === t} onChange={() => set(i, 'scoreType', t)} />{t}</label>
                ))}
              </fieldset>
            </div>
          </div>
        )
      })}
      {errors.education && <p className="error">{errors.education}</p>}
      {rows.length < MAX_EDUCATION && <button type="button" className="button plain" onClick={add}>Add another qualification</button>}
    </>
  )
}
