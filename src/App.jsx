import { lazy, Suspense, useEffect, useState } from 'react'
import Home from './Home.jsx'
import { JobsPage, JobPage } from './Jobs.jsx'
import { Mark } from './art/Scenes.jsx'
import { useJobs } from './lib/jobs.js'
import { CONTACT } from './content.js'

const Admin = lazy(() => import('./Admin.jsx')) // loaded only when it is opened
const LINKS = [['about', 'About'], ['deliver', 'What we deliver'], ['process', 'How it works'], ['why', 'Why join'], ['job', 'Job description']]
const TOP = LINKS.filter(([id]) => ['about', 'process', 'why'].includes(id)) // the bar at the top; the footer shows all
const read = () => window.location.hash.slice(1)

export default function App() {
  const [hash, setHash] = useState(read)
  const [menu, setMenu] = useState(false)
  const [choice, setChoice] = useState(null)
  const data = useJobs()
  const jobId = hash.startsWith('job-') ? hash.slice(4) : ''
  const page = hash === 'jobs' ? 'jobs' : jobId ? 'job' : 'home'

  useEffect(() => {
    const change = () => { setHash(read()); setMenu(false) }
    window.addEventListener('hashchange', change)
    return () => window.removeEventListener('hashchange', change)
  }, [])
  useEffect(() => {
    const target = page === 'home' && hash && document.getElementById(hash)
    if (target) target.scrollIntoView()
    else window.scrollTo({ top: 0, behavior: 'instant' })
  }, [hash, page])

  if (hash === 'admin') return <Suspense fallback={null}><Admin /></Suspense>
  return (
    <>
      <div className="scrolled" aria-hidden="true" />
      <header className="site-head" onKeyDown={(e) => { if (e.key === 'Escape') setMenu(false) }}>
        <div className="wrap">
          <a href="#home" className="logo" aria-label="Kannan Infra Projects, home"><Mark /><span><strong><span className="name">Kannan</span><sup>®</sup></strong><small>Infra Projects</small></span></a>
          <nav id="menu" className={menu ? 'open' : ''} aria-label="Main">{TOP.map(([id, t]) => <a key={id} href={`#${id}`} onClick={() => setMenu(false)}>{t}</a>)}</nav>
          <a className="button" href="#register">Apply now</a>
          <button type="button" className="menu-button" aria-expanded={menu} aria-controls="menu" aria-label={menu ? 'Close menu' : 'Open menu'} onClick={() => setMenu(!menu)}><span /></button>
        </div>
      </header>
      {/* Home stays loaded, so reading about a job does not clear the form. */}
      <main hidden={page !== 'home'}><Home data={data} choice={choice} /></main>
      {page === 'jobs' && <main><JobsPage data={data} /></main>}
      {page === 'job' && <main><JobPage id={jobId} data={data} onApply={(c) => { setChoice(c); window.location.hash = 'register' }} /></main>}
      <footer id="location">
        <div className="wrap foot">
          <div>
            <p className="foot-title">GETs <span className="gold">Programme</span></p>
            <p>A knowledge initiative by Kannan Infra that gives graduates real-world exposure and strong core engineering knowledge.</p>
          </div>
          <div>
            <h2>Contact us</h2>
            <p>{CONTACT.address.map((l) => <span key={l}>{l}</span>)}</p>
            <p>{CONTACT.phones.map((n) => <a key={n} href={`tel:${n.replace(/ /g, '')}`}>{n}</a>)}<a href={`mailto:${CONTACT.email}`}>{CONTACT.email}</a><a href={CONTACT.map} target="_blank" rel="noreferrer">Open in Google Maps</a></p>
          </div>
          <nav aria-label="Footer">
            <h2>Continue exploring</h2>
            {LINKS.map(([id, t]) => <a key={id} href={`#${id}`}>{t}</a>)}
            <a href="https://www.kipipl.com">www.kipipl.com</a>
          </nav>
        </div>
        <p className="wrap copy">© {new Date().getFullYear()} Kannan Infra Projects India Pvt. Ltd.</p>
      </footer>
    </>
  )
}
