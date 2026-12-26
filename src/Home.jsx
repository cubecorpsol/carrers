import { JobCard, JobsStatus } from './Jobs.jsx'
import Steps from './components/Steps.jsx'
import RegisterForm from './RegisterForm.jsx'
import { CivilMan, CivilWoman, Developer, Portrait, Team } from './art/People.jsx'
import { DrawingScene, GrowScene, PlantScene } from './art/Scenes.jsx'
import { FIGURES, PLACES, HIRING, ABOUT, WHY, GET_JOB, farmhouse } from './content.js'

const SCENES = [PlantScene, DrawingScene, GrowScene]
const WHO = [
  [CivilWoman, 'Core engineering', 'Freshers and experienced candidates.'],
  [Developer, 'Any stream', 'Candidates who are willing to learn and adapt.'],
]
const Label = ({ children }) => <p className="label">{children}</p>

export default function Home({ data, choice }) {
  return (
    <>
      <section className="hero" id="home">
        <img src={farmhouse} alt="Grey Matter, the Kannan Infra concept farmhouse, lit up at night around its pool" />
        <svg className="arcs" viewBox="0 0 1440 800" preserveAspectRatio="xMaxYMax slice" aria-hidden="true">
          <circle className="ring" cx="990" cy="360" r="250" fill="none" stroke="#fdb913" strokeWidth="2" strokeDasharray="3 9" opacity=".75" />
          <path d="M560 820 Q1010 740 1460 470" fill="none" stroke="#fdb913" strokeWidth="3" /><path d="M640 820 Q1080 700 1460 600" fill="none" stroke="#ffe2a0" strokeWidth="1.500" opacity=".7" />
        </svg>
        <div className="wrap hero-grid">
          <div>
            <p className="tag">Knowledge initiative by Kannan Infra</p>
            <h1>GETs <span className="outline">Programme</span></h1>
            <p className="hero-lead">Graduate Engineering Trainees. <strong>Build your career with us.</strong></p>
            <div className="actions"><a className="button big" href="#register">Apply for the GET programme</a><a className="text-link" href="#about">Discover the programme</a></div>
          </div>
          <div className="quote"><span aria-hidden="true">“</span><p>Apply academic knowledge to practical work.</p><small>Building talent at Kannan Infra Group</small></div>
          <svg className="hero-people" viewBox="-100 -470 400 330" aria-hidden="true"><g transform="translate(182 0)"><CivilWoman /></g><g transform="translate(10 14)"><CivilMan /></g></svg>
        </div>
      </section>
      <div className="stripe" aria-hidden="true" />

      <section className="band light" id="about">
        <div className="wrap about">
          <div className="team-box"><Team /><p className="chip one">Real-world exposure</p><p className="chip two">Core engineering</p><p className="chip three">Learn and grow</p></div>
          <div>
            <Label>About the initiative</Label>
            <h2 className="calm">Building talent at Kannan Infra Group with <span className="gold">real work.</span></h2>
            {ABOUT.map((t) => <p key={t}>{t}</p>)}
          </div>
        </div>
      </section>

      <section className="band white compact" id="deliver">
        <div className="wrap">
          <Label>Our capabilities</Label>
          <div className="head"><h2>What we deliver</h2><p>Since 1990 we have supplied building materials from our own campus near Chennimalai to Erode, Tiruppur and Namakkal districts.</p></div>
          <dl className="figures">{FIGURES.map(([n, t]) => <div key={n}><dt>{t}</dt><dd>{n}</dd></div>)}</dl>
          <p className="swipe">Swipe to see more photos</p>
          <div className="places" tabIndex={0} role="group" aria-label="Campus photos">
            {PLACES.map((p) => <figure key={p.title}><img src={p.img} alt={p.alt} loading="lazy" /><figcaption>{p.title}</figcaption></figure>)}
          </div>
        </div>
      </section>

      <section className="band navy" id="process">
        <div className="wrap">
          <Label>Your path forward</Label>
          <div className="head"><h2>How the programme works</h2><p>Four simple steps take you from your application to your first day on campus.</p></div>
          <Steps steps={HIRING} />
        </div>
      </section>

      <section className="band cream" id="why">
        <div className="wrap">
          <Label>Learn by doing</Label>
          <div className="head"><h2>Why join us?</h2><p>This is the right place to learn and grow, because the work is real and the people who do it are close by.</p></div>
          <div className="why">{WHY.map(([t, d], i) => { const Scene = SCENES[i]; return <article key={t}><Scene /><div><h3>{t}</h3><p>{d}</p></div></article> })}</div>
        </div>
      </section>

      <section className="band white" id="job">
        <div className="wrap">
          <Label>The role</Label>
          <div className="head"><h2>Job description</h2><p><strong>Graduate Engineering Trainee.</strong> {GET_JOB.summary}</p></div>
          <div className="jd">{GET_JOB.parts.map(([t, items]) => <div key={t}><h3>{t}</h3><ul>{items.map((x) => <li key={x}>{x}</li>)}</ul></div>)}</div>
          <div className="page-head openings"><h3>Current openings</h3>{data.jobs.length > 3 && <a className="text-link" href="#jobs">See all {data.jobs.length}</a>}</div>
          <JobsStatus data={data} />
          <div className="job-list">{data.jobs.slice(0, 3).map((j) => <JobCard key={j.id} job={j} />)}</div>
        </div>
      </section>

      <section className="band deep" id="who">
        <div className="wrap who">
          <div>
            <Label>The right attitude</Label>
            <h2>Who should <span className="gold">apply?</span></h2>
            <p>We look for curiosity and effort first. Tell us what you know and what you want to learn.</p>
          </div>
          <ul>{WHO.map(([Who, t, d]) => <li key={t}><Portrait who={Who} bg="#fdb913" /><div><h3>{t}</h3><p>{d}</p></div></li>)}</ul>
        </div>
      </section>

      <section className="band apply" id="register">
        <div className="wrap">
          <Label>Your next big chapter</Label>
          <div className="head"><h2>Ready to begin?</h2><p>Bring what you studied and your will to learn. We will bring the campus, the machines and the people to learn from.</p></div>
          <RegisterForm choice={choice} jobs={data.jobs} jobsReady={data.state === 'ready'} />
        </div>
      </section>
    </>
  )
}
