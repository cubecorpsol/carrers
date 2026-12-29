import { useEffect, useMemo, useRef, useState } from 'react'
import { Mark } from './art/Scenes.jsx'
import { adminCall, save, toBytes, toObjects, today } from './lib/admin.js'
import { makeXlsx } from './lib/xlsx.js'
import './admin.css'

const KEY = 'kipi-admin' // only the session key, never the password. It ends with the tab.
const PAGE = 50
const TYPES = { pdf: 'application/pdf', doc: 'application/msword', docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' }
const GROUPS = [
  ['Application', ['Candidate ID', 'Application Status', 'Job Title', 'Job ID', 'Department', 'Registration Date', 'Can Join', 'Can Work On Site', 'Willing to Relocate']],
  ['Personal', ['Mobile Number', 'Email Address', "Father's Name", 'Date of Birth', 'Gender']],
  ['Address', ['Street', 'Area / Locality', 'Town', 'Current City', 'State', 'PIN Code', 'Location Check']],
  ['Profile', ['Fresher / Experienced', 'Experience (Years)', 'Highest Qualification', 'Degree', 'Specialization', 'Current Student', 'Graduation Year', 'Skills', 'Introduction', 'Statement of Purpose']],
]
const HIDDEN = ['First Name', 'Last Name', 'Resume File ID', 'Resume Link']
const store = { get: () => { try { return sessionStorage.getItem(KEY) || '' } catch { return '' } }, set: (v) => { try { if (v) sessionStorage.setItem(KEY, v); else sessionStorage.removeItem(KEY) } catch { /* private mode */ } } }
const nameOf = (c) => `${c['First Name']} ${c['Last Name']}`.trim()
const niceTime = (v) => { const d = new Date(v.replace(' ', 'T')); return v && !Number.isNaN(+d) ? d.toLocaleString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', ...(v.length > 10 && { hour: 'numeric', minute: '2-digit' }) }) : v }

function Login({ note, onLogin }) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  async function submit(e) {
    e.preventDefault()
    const f = new FormData(e.currentTarget)
    setBusy(true)
    setError('')
    const out = await adminCall('adminLogin', { id: f.get('id'), password: f.get('password') })
    setBusy(false)
    if (out.ok) onLogin(out.token)
    else setError(out.message)
  }
  return (
    <main className="admin-login">
      <form onSubmit={submit}>
        <span className="logo"><Mark /><span><strong><span className="name">Kannan</span><sup>®</sup></strong><small>Infra Projects</small></span></span>
        <h1>Admin login</h1>
        <label htmlFor="admin-id">Admin ID</label>
        <input id="admin-id" name="id" required autoComplete="username" autoCapitalize="none" spellCheck="false" autoFocus />
        <label htmlFor="admin-password">Password</label>
        <input id="admin-password" name="password" type="password" required autoComplete="current-password" />
        <p className="admin-error" role="alert">{error || note}</p>
        <button className="button" disabled={busy}>{busy ? 'Checking' : 'Log in'}</button>
        <a href="#home">Back to the website</a>
      </form>
    </main>
  )
}

function Rows({ title, data, id, skip = 1 }) {
  const rows = data.rows.filter((r) => r[0] === id)
  if (!rows.length) return null
  return (
    <section>
      <h3>{title}</h3>
      <div className="scroll-x"><table><thead><tr>{data.headers.slice(skip).map((h) => <th key={h}>{h}</th>)}</tr></thead>
        <tbody>{rows.map((r, i) => <tr key={i}>{r.slice(skip).map((v, j) => <td key={j}>{v || '-'}</td>)}</tr>)}</tbody></table></div>
    </section>
  )
}

function Details({ person, data, onClose, onResume, busy, error }) {
  const box = useRef(null)
  useEffect(() => { box.current.showModal() }, [])
  const known = [...GROUPS.flatMap(([, f]) => f), ...HIDDEN]
  const other = Object.keys(person).filter((h) => h && !known.includes(h))
  const id = person['Candidate ID']
  return (
    <dialog ref={box} className="admin-details" aria-labelledby="person-name" onClose={onClose} onClick={(e) => { if (e.target === box.current) box.current.close() }}>
      <div className="inner">
        <header>
          <div><h2 id="person-name">{nameOf(person)}</h2><p>{id}</p></div>
          <button type="button" className="quiet" onClick={() => box.current.close()}>Close</button>
        </header>
        <div className="admin-actions">
          <button type="button" className="button" disabled={busy} onClick={() => onResume(person)}>{busy ? 'Getting the resume' : 'Download resume'}</button>
          <a href={`tel:+91${person['Mobile Number']}`}>Call</a>
          <a href={`mailto:${person['Email Address']}`}>Email</a>
          {/^https:\/\/(drive|docs)\.google\.com\//.test(person['Resume Link']) && <a href={person['Resume Link']} target="_blank" rel="noreferrer">Open in Google Drive</a>}
        </div>
        {error && <p className="admin-error" role="alert">{error}</p>}
        {[...GROUPS, ...(other.length ? [['Other', other]] : [])].map(([title, fields]) => (
          <section key={title}><h3>{title}</h3><dl>{fields.filter((f) => person[f]).map((f) => <div key={f}><dt>{f}</dt><dd>{f === 'Registration Date' ? niceTime(person[f]) : person[f]}</dd></div>)}</dl></section>
        ))}
        <Rows title="Education" data={data.education} id={id} />
        <Rows title="Experience" data={data.experience} id={id} />
      </div>
    </dialog>
  )
}

function Choice({ label, value, options, onChange }) {
  return <label>{label}<select value={value} onChange={(e) => onChange(e.target.value)}><option value="">All</option>{options.map((o) => <option key={o}>{o}</option>)}</select></label>
}

function Dashboard({ data, loading, error, onRefresh, onLogout, call }) {
  const [tab, setTab] = useState('people')
  const [find, setFind] = useState('')
  const [pick, setPick] = useState({ status: '', department: '', job: '', type: '' })
  const [oldest, setOldest] = useState(false)
  const [count, setCount] = useState(PAGE)
  const [open, setOpen] = useState('')
  const [busy, setBusy] = useState('')
  const [fileError, setFileError] = useState({})

  const people = useMemo(() => toObjects(data.candidates), [data])
  const jobs = useMemo(() => toObjects(data.jobs), [data])
  const values = (h) => [...new Set(people.map((p) => p[h]).filter(Boolean))].sort()
  const shown = useMemo(() => {
    const words = find.toLowerCase().split(/\s+/).filter(Boolean)
    const list = people.filter((p) => {
      if (pick.status && p['Application Status'] !== pick.status) return false
      if (pick.department && p.Department !== pick.department) return false
      if (pick.job && p['Job Title'] !== pick.job) return false
      if (pick.type && p['Fresher / Experienced'] !== pick.type) return false
      const text = Object.values(p).join(' ').toLowerCase()
      return words.every((w) => text.includes(w))
    })
    return list.sort((a, b) => a['Registration Date'].localeCompare(b['Registration Date']) * (oldest ? 1 : -1))
  }, [people, find, pick, oldest])
  const since = (d) => people.filter((p) => p['Registration Date'].slice(0, 10) >= d).length
  const type = (t) => people.filter((p) => p['Fresher / Experienced'] === t).length
  const choose = (k) => (v) => { setPick({ ...pick, [k]: v }); setCount(PAGE) }
  const person = people.find((p) => p['Candidate ID'] === open)
  const narrowed = find.trim() || Object.values(pick).some(Boolean)

  async function resume(p) {
    const id = p['Candidate ID']
    setBusy(id)
    setFileError({})
    const out = await call('adminResume', { candidateId: id })
    setBusy('')
    if (out.ok) save(new Blob([toBytes(out.data)], { type: TYPES[out.name.split('.').pop().toLowerCase()] || 'application/octet-stream' }), out.name)
    else setFileError({ id, text: out.message })
  }
  function excel() {
    const ids = new Set(shown.map((p) => p['Candidate ID']))
    const order = new Map(shown.map((p, i) => [p['Candidate ID'], i]))
    const only = ({ headers, rows }) => ({ headers, rows: rows.filter((r) => ids.has(r[0])).sort((a, b) => order.get(a[0]) - order.get(b[0])) })
    const bytes = makeXlsx([{ name: 'Candidates', ...only(data.candidates) }, { name: 'Education', ...only(data.education) }, { name: 'Experience', ...only(data.experience) }, { name: 'Jobs', ...data.jobs }])
    save(new Blob([bytes], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }), `KIPI-applications-${today()}.xlsx`)
  }

  return (
    <div className="admin">
      <header className="admin-head"><div className="wrap">
        <span className="logo"><Mark /><span><strong><span className="name">Kannan</span><sup>®</sup></strong><small>Admin</small></span></span>
        <button type="button" className="quiet" onClick={onRefresh} disabled={loading}>{loading ? 'Loading' : 'Refresh'}</button>
        <button type="button" className="quiet" onClick={onLogout}>Log out</button>
      </div></header>
      <main className="wrap">
        {error && <p className="admin-error" role="alert">{error}</p>}
        <dl className="admin-totals">
          {[['Applications', people.length], ['Today', since(today())], ['Last 7 days', since(today(6))], ['Freshers', type('Fresher')], ['Experienced', type('Experienced')]].map(([t, n]) => <div key={t}><dt>{t}</dt><dd>{n}</dd></div>)}
        </dl>
        <div className="admin-tabs">
          <button type="button" aria-pressed={tab === 'people'} onClick={() => setTab('people')}>Applications</button>
          <button type="button" aria-pressed={tab === 'jobs'} onClick={() => setTab('jobs')}>Job openings</button>
        </div>

        {tab === 'jobs' ? (
          <section className="admin-jobs">
            {jobs.map((j) => (
              <details key={j['Job ID']}><summary><strong>{j.Title}</strong><span className="pill">{j.Status}</span><span>{people.filter((p) => p['Job ID'] === j['Job ID']).length} applied</span></summary>
                <dl>{Object.entries(j).filter(([h, v]) => v && h !== 'Title').map(([h, v]) => <div key={h}><dt>{h}</dt><dd>{v}</dd></div>)}</dl></details>
            ))}
            <p className="admin-note">Edit openings in the Jobs tab of the Google Sheet.</p>
          </section>
        ) : <>
          <div className="admin-tools">
            <label className="grow">Search<input type="search" placeholder="Name, mobile, email, skill or place" value={find} onChange={(e) => { setFind(e.target.value); setCount(PAGE) }} /></label>
            <Choice label="Status" value={pick.status} options={values('Application Status')} onChange={choose('status')} />
            <Choice label="Department" value={pick.department} options={values('Department')} onChange={choose('department')} />
            <Choice label="Job" value={pick.job} options={values('Job Title')} onChange={choose('job')} />
            <Choice label="Experience" value={pick.type} options={values('Fresher / Experienced')} onChange={choose('type')} />
            <label>Order<select value={oldest ? 'o' : 'n'} onChange={(e) => setOldest(e.target.value === 'o')}><option value="n">Newest first</option><option value="o">Oldest first</option></select></label>
          </div>
          <div className="admin-line">
            <p role="status">{shown.length === people.length ? `${people.length} application${people.length === 1 ? '' : 's'}` : `${shown.length} of ${people.length} applications`}{narrowed && <button type="button" className="link" onClick={() => { setFind(''); setPick({ status: '', department: '', job: '', type: '' }) }}>Clear search</button>}</p>
            <button type="button" className="button" onClick={excel} disabled={!shown.length}>Download Excel</button>
          </div>
          {shown.length ? (
            <table className="admin-table">
              <thead><tr>{['Candidate', 'Contact', 'Department', 'Qualification', 'Place', 'Applied', 'Status', 'Resume'].map((h) => <th key={h} scope="col">{h}</th>)}</tr></thead>
              <tbody>{shown.slice(0, count).map((p) => {
                const id = p['Candidate ID']
                return (
                  <tr key={id}>
                    <td data-label="Candidate"><button type="button" className="link" onClick={() => { setOpen(id); setFileError({}) }}>{nameOf(p)}</button><small>{id}</small></td>
                    <td data-label="Contact">{p['Mobile Number']}<small>{p['Email Address']}</small></td>
                    <td data-label="Department">{p.Department}<small>{p['Fresher / Experienced']}</small></td>
                    <td data-label="Qualification">{p.Degree}<small>{p.Specialization}</small></td>
                    <td data-label="Place">{p['Current City']}<small>{p.State}</small></td>
                    <td data-label="Applied">{niceTime(p['Registration Date'].slice(0, 10))}</td>
                    <td data-label="Status"><span className="pill">{p['Application Status']}</span></td>
                    <td data-label="Resume"><button type="button" className="link" disabled={Boolean(busy)} aria-label={`Download resume of ${nameOf(p)}`} onClick={() => resume(p)}>{busy === id ? 'Getting' : 'Download'}</button>{fileError.id === id && !person && <small className="admin-error">{fileError.text}</small>}</td>
                  </tr>
                )
              })}</tbody>
            </table>
          ) : <p className="admin-empty">{people.length ? 'No application matches this search.' : 'No applications yet. They appear here as soon as someone applies.'}</p>}
          {shown.length > count && <button type="button" className="quiet more" onClick={() => setCount(count + PAGE)}>Show {Math.min(PAGE, shown.length - count)} more</button>}
        </>}
      </main>
      {person && <Details person={person} data={data} busy={busy === open} error={fileError.id === open ? fileError.text : ''} onResume={resume} onClose={() => setOpen('')} />}
    </div>
  )
}

export default function Admin() {
  const [token, setToken] = useState(store.get)
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const leave = (note = '') => { store.set(''); setToken(''); setData(null); setError(note) }
  async function call(action, body) {
    const out = await adminCall(action, { ...body, token })
    if (out.code === 'LOGIN') leave(out.message)
    return out
  }
  async function load() {
    setLoading(true)
    setError('')
    const out = await call('adminData')
    setLoading(false)
    if (out.ok) setData(out)
    else setError(out.message)
  }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { if (token) load() }, [token])
  useEffect(() => {
    const title = document.title
    document.title = 'Admin | Kannan Infra Projects'
    return () => { document.title = title }
  }, [])

  if (!token) return <Login note={error} onLogin={(t) => { store.set(t); setError(''); setToken(t) }} />
  if (!data) return <main className="admin-login"><div className="wait" role="status">{error ? <><p className="admin-error">{error}</p><button type="button" className="button" onClick={load}>Try again</button><button type="button" className="link" onClick={() => leave()}>Log out</button></> : 'Loading the applications'}</div></main>
  return <Dashboard data={data} loading={loading} error={error} onRefresh={load} call={call} onLogout={() => { adminCall('adminLogout', { token }); leave() }} />
}
