import { useState } from 'react'
import { niceDate } from './lib/jobs.js'

function Tags({ job }) {
  return (
    <ul className="tags">
      {job.type && <li>{job.type}</li>}
      {job.experience && <li>{job.experience}</li>}
      {job.posted && <li>Posted {niceDate(job.posted)}</li>}
    </ul>
  )
}

export function JobCard({ job }) {
  return (
    <article className="job-card">
      <h3><a href={`#job-${job.id}`}>{job.title}</a></h3>
      <p>{[job.department, job.location].filter(Boolean).join(', ')}</p>
      <Tags job={job} />
    </article>
  )
}

export function JobsStatus({ data }) {
  if (data.state === 'loading') return <p className="empty" role="status">Loading openings</p>
  if (data.state === 'ready' && data.jobs.length) return null
  return (
    <div className="empty">
      <p>{data.state === 'error' ? 'Openings could not be loaded right now.' : 'There are no openings listed today.'} You can still register your profile, and HR will contact you when a role suits you.</p>
      <a className="button" href="#register">Register your profile</a>
    </div>
  )
}

export function JobsPage({ data }) {
  const [department, setDepartment] = useState('')
  const departments = [...new Set(data.jobs.map((j) => j.department).filter(Boolean))].sort()
  const shown = data.jobs.filter((j) => !department || j.department === department)
  return (
    <div className="wrap page">
      <div className="page-head">
        <h1>Current openings</h1>
        {departments.length > 1 && (
          <div className="field box">
            <label htmlFor="job-filter">Department</label>
            <select id="job-filter" value={department} onChange={(e) => setDepartment(e.target.value)}>
              <option value="">All departments</option>
              {departments.map((d) => <option key={d}>{d}</option>)}
            </select>
          </div>
        )}
      </div>
      <JobsStatus data={data} />
      <div className="job-list">{shown.map((j) => <JobCard key={j.id} job={j} />)}</div>
    </div>
  )
}

const List = ({ title, items }) => (items.length ? <><h2>{title}</h2><ul>{items.map((t) => <li key={t}>{t}</li>)}</ul></> : null)

export function JobPage({ id, data, onApply }) {
  const job = data.jobs.find((j) => j.id === id)
  if (!job) {
    return (
      <div className="wrap page">
        <h1>{data.state === 'loading' ? 'Loading job' : 'This job is not open'}</h1>
        {data.state !== 'loading' && <p className="lead">It may have closed. <a href="#jobs">See current openings</a></p>}
      </div>
    )
  }
  const others = data.jobs.filter((j) => j.id !== id).slice(0, 3)
  const facts = [['Department', job.department], ['Location', job.location], ['Openings', job.openings], ['Last date to apply', job.lastDate && niceDate(job.lastDate)], ['Job ID', job.id]].filter(([, v]) => v)
  return (
    <div className="wrap page">
      <a className="text-link" href="#jobs">All openings</a>
      <div className="job-head">
        <div><h1>{job.title}</h1><Tags job={job} /></div>
        <button type="button" className="button big" onClick={() => onApply({ jobId: job.id, department: job.department })}>Apply now</button>
      </div>
      <div className="job-body">
        <div className="job-text">
          {job.description && <><h2>Description</h2><p>{job.description}</p></>}
          <List title="What you will do" items={job.responsibilities} />
          <List title="Basic qualifications" items={job.basic} />
          <List title="Preferred qualifications" items={job.preferred} />
        </div>
        <aside>
          <dl className="facts">{facts.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
          {others.length > 0 && <><h2>Other openings</h2>{others.map((j) => <JobCard key={j.id} job={j} />)}</>}
        </aside>
      </div>
    </div>
  )
}
