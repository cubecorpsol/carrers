import { newId } from './lib/id.js'
import { useCallback, useEffect, useRef, useState } from 'react'
import Field, { YesNo } from './components/Field.jsx'
import EducationList, { emptyEducation } from './components/EducationList.jsx'
import ExperienceList, { emptyExperience } from './components/ExperienceList.jsx'
import GetLocation from './components/GetLocation.jsx'
import ResumeUpload from './components/ResumeUpload.jsx'
import Turnstile from './components/Turnstile.jsx'
import { CANDIDATE_TYPES, MAX_PURPOSE, MAX_SKILLS, MAX_ABOUT, countSkills, DEPARTMENTS, GENDERS, JOIN_BY, NEEDS_DEGREE, QUALIFICATIONS, STATES, TURNSTILE_SITE_KEY } from './config.js'
import { validate, checkFile } from './lib/validate.js'
import { readResume } from './lib/readResume.js'
import { addressFromPin, compareAddress, compareDistance } from './lib/matchPlace.js'
import { lookUpPin, pinResult } from './lib/pins.js'
import { moveOnEnter } from './lib/enterKey.js'
import { registerCandidate } from './lib/api.js'

const blank = () => ({
  jobId: '', firstName: '', lastName: '', fatherName: '', dob: '', gender: '', mobile: '', email: '', currentCity: '', street: '', area: '', town: '', state: 'Tamil Nadu', pin: '', locationAway: false, relocate: '',
  introduction: '', skills: '', purpose: '', candidateType: '', experienceYears: '', experience: [emptyExperience()],
  highestQualification: '', isStudent: '', gradYear: '', education: [emptyEducation()],
  department: '', otherDepartment: '', siteWork: '', joinBy: '', consent: false, website: '',
})

const FILLED = {
  firstName: 'first name', lastName: 'last name', fatherName: "father's name", dob: 'date of birth', gender: 'gender', mobile: 'mobile number', email: 'email address',
  currentCity: 'current city', street: 'street', area: 'area', town: 'town', state: 'state', pin: 'PIN code', introduction: 'introduction', skills: 'skills', candidateType: 'fresher or experienced', experience: 'work experience', experienceYears: 'years of experience',
  highestQualification: 'highest qualification', isStudent: 'student status', gradYear: 'graduation year', education: 'education history',
}
// Shown only after "fresher or experienced" is answered
const LATER = ['experienceYears', 'experience', 'highestQualification', 'isStudent', 'gradYear', 'education']
const NOT_LISTED = 'Not listed, I will type it'
const YEARS = Array.from({ length: 7 }, (_, i) => String(new Date().getFullYear() + i))

// Kept for this browser tab only, so a refresh does not lose the form and a shared computer does not keep it.
const KEY = 'kipi-application'
const load = () => {
  try {
    const d = JSON.parse(sessionStorage.getItem(KEY))
    return d?.form ? { form: { ...blank(), ...d.form, consent: false }, byPin: d.byPin || {} } : null
  } catch { return null }
}
const save = (d) => { try { d ? sessionStorage.setItem(KEY, JSON.stringify(d)) : sessionStorage.removeItem(KEY) } catch { /* storage is blocked: the form still works */ } }

export default function RegisterForm({ choice, jobs, jobsReady }) {
  const [saved] = useState(load)
  const [form, setForm] = useState(() => saved?.form || blank())
  const [file, setFile] = useState(null)
  const [errors, setErrors] = useState({})
  const [message, setMessage] = useState('')
  const [sending, setSending] = useState(false)
  const [done, setDone] = useState(null)
  const [token, setToken] = useState('')
  const [attempt, setAttempt] = useState(0)
  const [auto, setAuto] = useState(() => new Set()) // fields filled from the resume and not edited since
  const [reading, setReading] = useState('')
  const [place, setPlace] = useState(null) // address found by Get location, kept in memory only
  const [askPin, setAskPin] = useState(false) // Get location found no position and there is no PIN code yet
  const byHelp = useRef(saved?.byPin || {}) // what the PIN code filled in, so that a new PIN code can replace it
  const [typeArea, setTypeArea] = useState(false) // the area is not in the list, so it is typed
  const [pinData, setPinData] = useState(null) // India Post names for the typed PIN code
  const readCount = useRef(0)
  const submissionId = useRef(newId())
  const heading = useRef(null)
  const onToken = useCallback((t) => setToken(t), [])

  const clear = (key) => setErrors((e) => Object.fromEntries(Object.entries(e).filter(([k]) => k !== key && !(['education', 'experience'].includes(key) && k.startsWith(`${key}.`)))))
  const edited = (name) => setAuto((a) => (a.has(name) ? new Set([...a].filter((n) => n !== name)) : a))
  const set = (name, value) => { setForm((f) => ({ ...f, [name]: value })); clear(name); setMessage(''); edited(name) }
  const p = (name) => ({ auto: auto.has(name), id: name, value: form[name], error: errors[name], onChange: (v) => set(name, v) })

  useEffect(() => { if (choice) setForm((f) => ({ ...f, jobId: choice.jobId || '', department: DEPARTMENTS.includes(choice.department) ? choice.department : f.department })) }, [choice])
  useEffect(() => { if (!done) save({ form, byPin: byHelp.current }) }, [form, done])
  useEffect(() => { if (done) { heading.current?.focus({ preventScroll: true }); heading.current?.scrollIntoView({ block: 'center' }) } }, [done])

  const job = jobs.find((j) => j.id === form.jobId)
  // The job closed after the form was started.
  useEffect(() => { if (jobsReady && form.jobId && !job) setForm((f) => ({ ...f, jobId: '' })) }, [jobsReady, form.jobId, job])
  const live = useRef(form) // the newest answers, because finding a position takes a few seconds
  live.current = form
  const compare = (f, at) => (at.near ? compareDistance(f, at.near) : compareAddress(f, at))
  const check = place && compare(form, place)
  // An address from Google is stronger than the PIN code list, so it settles the address by itself.
  const pinCheck = (data) => (check?.result === 'same' && !place.near ? null : pinResult(form, data))
  const byPin = pinCheck(pinData)
  const addressField = (name) => ({ ...p(name), error: errors[name] || byPin?.errors[name] })
  useEffect(() => {
    let current = true
    lookUpPin(form.pin.trim()).then((d) => { if (current) setPinData(d) })
    return () => { current = false }
  }, [form.pin])
  const pin = form.pin.trim()
  const entry = pinData?.pin === pin ? pinData.list[pin] : null
  // Returns true when there is a known PIN code to fill the address from.
  function fillFromPin() {
    if (!entry) return false
    // An address from Google is exact, so it is left alone.
    if (place && !place.near && check.result === 'same') return true
    const use = addressFromPin(live.current, pin, pinData.list, byHelp.current)
    byHelp.current = { ...byHelp.current, ...use }
    if (use.area === '') setTypeArea(false)
    setForm((old) => ({ ...old, ...use }))
    setErrors((e) => Object.fromEntries(Object.entries(e).filter(([k]) => !use[k])))
    return true
  }
  // Every new PIN code updates the places at once.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { fillFromPin() }, [entry])
  // Once the PIN code is known, the area is chosen from its post offices. An area that was typed first is kept.
  const places = entry ? [...new Set([entry[1], ...entry.slice(3), entry[2]])].filter(Boolean) : []
  const listed = places.length > 0 && !typeArea && (!form.area || places.includes(form.area))
  const showErrors = (found, text) => {
    setErrors(found)
    setMessage(text)
    setTimeout(() => {
      const el = document.querySelector('.form [aria-invalid="true"]')
      el?.focus({ preventScroll: true })
      el?.closest('.field, .upload, .record, .match')?.scrollIntoView({ block: 'center' })
    }, 60)
  }
  const count = (n) => (n === 1 ? 'Correct the highlighted detail and submit again.' : `Correct the ${n} highlighted details and submit again.`)

  // Fills empty fields, and fields an earlier resume filled. It never replaces what the candidate typed.
  async function fillFrom(f) {
    const run = ++readCount.current
    setReading('busy')
    const { status, details } = await readResume(f)
    if (run !== readCount.current) return
    const start = blank()
    const open = (name) => auto.has(name) || (name === 'education'
      ? form.education.every((e) => !e.institution && !e.qualification && !e.score)
      : name === 'experience' ? form.experience.every((e) => !e.company && !e.role)
      : !form[name] || (name === 'state' && form.state === start.state))
    const next = {}
    for (const name of auto) next[name] = start[name]
    const names = Object.keys(details).filter((n) => n in start && open(n))
    for (const n of names) next[n] = n === 'education' ? details.education.map((e) => ({ ...emptyEducation(), ...e })) : n === 'experience' ? details.experience.map((e) => ({ ...emptyExperience(), ...e })) : details[n]
    setForm((old) => ({ ...old, ...next }))
    setAuto(new Set(names))
    setErrors((e) => Object.fromEntries(Object.entries(e).filter(([k]) => !names.includes(k.split('.')[0]))))
    setReading(status === 'ok' && !names.length ? '' : status)
  }

  // Puts the address from "Get location" in the form. Parts that were not found are left alone.
  function putAddress(address) {
    const use = Object.fromEntries(Object.entries(address).filter(([, v]) => v))
    setForm((f) => ({ ...f, ...use, locationAway: false }))
    setAuto((a) => new Set([...a].filter((n) => !(n in use))))
    setErrors((e) => Object.fromEntries(Object.entries(e).filter(([k]) => !(k in use) && k !== 'locationAway')))
    setMessage('')
  }
  // Compares with what is typed, then fills the empty boxes. Nothing is filled when the places differ, so two addresses never mix.
  function found(next) {
    const now = live.current
    setPlace(next)
    setAskPin(false)
    if (next.near) {
      set('locationAway', false)
      if (now.pin.trim()) return fillFromPin()
      next.auto = next.near[0].pin
      return set('pin', next.auto)
    }
    // Places that came from the PIN code were not typed, so the exact address may replace them.
    const own = Object.fromEntries(Object.entries(now).map(([n, v]) => [n, ['currentCity', 'town', 'area'].includes(n) && v && v === byHelp.current[n] ? '' : v]))
    const typed = ['currentCity', 'street', 'area', 'town', 'pin'].some((n) => own[n].trim())
    // The state starts as Tamil Nadu, so it counts as typed only when another part is.
    if (!typed) return putAddress(next.address)
    if (compareAddress(own, next).result === 'different') return set('locationAway', false)
    putAddress(Object.fromEntries(Object.entries(next.address).filter(([n]) => !own[n].trim())))
  }
  function noPosition() {
    setPlace(null)
    if (/^\d{6}$/.test(live.current.pin.trim())) return
    openSearch()
  }
  function openSearch() {
    setAskPin(true)
    setTimeout(() => document.getElementById('place-search')?.focus(), 60)
  }
  // Runs when Get location is pressed. A computer shows the search at once, because it often has no exact position.
  function start() {
    if (fillFromPin()) return true
    if (window.matchMedia('(pointer: fine)').matches && !/^\d{6}$/.test(pin)) openSearch()
    return false
  }
  function choosePlace(chosen) {
    byHelp.current = { ...byHelp.current, currentCity: form.currentCity, town: form.town, area: chosen.name }
    setTypeArea(false)
    setForm((f) => ({ ...f, pin: chosen.pin, area: chosen.name }))
    setAskPin(false)
    clear('pin')
    clear('area')
    setTimeout(() => document.getElementById('street')?.focus(), 60)
  }
  // From the list of PIN codes near the candidate. A different address is replaced, an unfinished one is completed.
  function choosePin(value) {
    if (check?.result === 'different') for (const n of ['currentCity', 'town', 'area']) byHelp.current[n] = form[n]
    set('pin', value)
  }
  function chooseArea(value) {
    if (value === NOT_LISTED) {
      setTypeArea(true)
      set('area', '')
      return setTimeout(() => document.getElementById('area')?.focus(), 60)
    }
    set('area', value)
    byHelp.current = { ...byHelp.current, area: value }
    if (!form.town.trim()) set('town', value)
  }

  async function submit(e) {
    e.preventDefault()
    if (sending) return
    const all = Object.fromEntries(Object.entries(validate(form, file)).filter(([k]) => form.candidateType || !LATER.some((n) => k === n || k.startsWith(`${n}.`))))
    const pinNow = pinCheck(await lookUpPin(form.pin.trim()))
    for (const [k, v] of Object.entries(pinNow?.errors || {})) all[k] ||= v
    if (check?.result === 'different' && !form.locationAway) all.locationAway = 'Correct your address, or tick this box.'
    const n = Object.keys(all).length
    if (n) return showErrors(all, count(n))
    if (TURNSTILE_SITE_KEY && !token) return setMessage('Complete the security check, then submit.')
    const locationCheck = check?.result === 'same' ? 'Matched' : check?.result === 'different' ? 'Different' : pinNow?.ok ? 'PIN code matched' : 'Not checked'
    setSending(true)
    setMessage('')
    const out = await registerCandidate({ ...form, locationCheck }, file, submissionId.current, token)
    setSending(false)
    setToken('')
    setAttempt((a) => a + 1)
    if (!out.ok) return out.fields && Object.keys(out.fields).length ? showErrors(out.fields, out.message) : setMessage(out.message)
    save(null)
    setDone({ id: out.candidateId, name: form.firstName.trim(), job: job?.title })
    setForm(blank())
    setPlace(null)
    setAskPin(false)
    byHelp.current = {}
    setTypeArea(false)
    setFile(null)
    setAuto(new Set())
    setReading('')
  }

  if (done) {
    return (
      <div className="glass done">
        <h3 ref={heading} tabIndex={-1}>Thank you, {done.name}. We have your application.</h3>
        {done.job && <p>Applied for: <strong>{done.job}</strong></p>}
        <p>Your Candidate ID</p>
        <p className="candidate-id">{done.id}</p>
        <p>Write it down or take a screenshot. Quote it whenever you contact us about your application.</p>
      </div>
    )
  }

  const listChange = (name) => (rows, key) => {
    setForm((f) => ({ ...f, [name]: rows }))
    edited(name)
    setMessage('')
    if (key) clear(key)
  }

  return (
    <form className="glass form" onSubmit={submit} onKeyDown={(e) => moveOnEnter(e, Boolean(file))} noValidate aria-labelledby="form-title">
      <div className="form-title">
        <h3 id="form-title">Application: {job ? job.title : 'GETs programme'}</h3>
        {job ? <button type="button" className="text-link" onClick={() => set('jobId', '')}>Apply without choosing a job</button> : jobs.length > 0 && <a className="text-link" href="#jobs">Choose a job</a>}
      </div>

      <p className="hint keys">Press Enter to go to the next empty box.</p>

      <section>
        <h4>1. Personal details</h4>
        <div className="grid">
          <Field label="First name" autoComplete="given-name" maxLength={80} {...p('firstName')} />
          <Field label="Last name or initial" autoComplete="family-name" maxLength={80} {...p('lastName')} />
          <Field label="Father's name" maxLength={80} {...p('fatherName')} />
          <Field half label="Date of birth" type="date" autoComplete="bday" {...p('dob')} />
          <Field half label="Gender" options={GENDERS} {...p('gender')} />
          <Field label="Mobile number" type="tel" autoComplete="tel" maxLength={16} {...p('mobile')} />
          <Field label="Email address" type="email" autoComplete="email" maxLength={120} {...p('email')} />
        </div>
      </section>

      <section>
        <h4>2. Address</h4>
        <div className="grid">
          <Field label="Current city" autoComplete="address-level2" maxLength={80} {...addressField('currentCity')} />
          <Field label="Street name" autoComplete="address-line1" maxLength={200} {...p('street')} />
          {listed
            ? <Field label="Area or locality" options={[...places, NOT_LISTED]} {...p('area')} onChange={chooseArea} />
            : <Field label="Area or locality" maxLength={80} {...p('area')} onChange={(v) => { setTypeArea(true); set('area', v) }}>
                {places.length > 0 && <button type="button" className="text-link small" onClick={() => { setTypeArea(false); set('area', '') }}>Choose from the list</button>}
              </Field>}
          <Field label="Town" maxLength={80} {...addressField('town')} />
          <Field half label="State" options={STATES} autoComplete="address-level1" {...addressField('state')} />
          <Field half label="PIN code" inputMode="numeric" autoComplete="postal-code" maxLength={6} {...addressField('pin')} />
          <GetLocation place={place} check={check} missing={place?.address ? ['street', 'area'].filter((n) => !place.address[n] && !form[n].trim()) : []} pin={pin} askPin={askPin && !place && !/^\d{6}$/.test(pin)} onStart={start} onPlace={choosePlace}
            away={form.locationAway} error={check?.result === 'different' ? errors.locationAway : ''} onFound={found} onNoPosition={noPosition}
            onReplace={() => putAddress(place.address)} onPin={choosePin} onAway={(v) => set('locationAway', v)} />
          <YesNo label="Are you willing to relocate?" hint="Our campus is at Chennimalai, in Erode district." {...p('relocate')} />
        </div>
      </section>

      <section>
        <h4>3. Professional experience</h4>
        <YesNo label="Are you a fresher or experienced?" options={CANDIDATE_TYPES} {...p('candidateType')} />
        {form.candidateType === 'Experienced' && <>
          <h5>Experience details</h5>
          {auto.has('experience') && <p className="notice">We filled in these jobs from your resume. Check every line.</p>}
          <div className="grid"><Field label="Total years of experience" inputMode="decimal" maxLength={4} {...p('experienceYears')} /></div>
          <ExperienceList rows={form.experience} errors={errors} onChange={listChange('experience')} />
        </>}
        {form.candidateType && <>
          <h5>Educational details</h5>
          <div className="grid">
            <Field label="Highest qualification" wide options={QUALIFICATIONS} {...p('highestQualification')} />
            <YesNo label="Are you currently a student?" {...p('isStudent')} />
            {form.isStudent === 'Yes' && <Field label="Expected graduation year" options={YEARS} {...p('gradYear')} />}
          </div>
          {auto.has('education') && <p className="notice fill">We filled in these qualifications from your resume. Check every line.</p>}
          <EducationList rows={form.education} errors={errors} needsBranch={NEEDS_DEGREE.includes(form.highestQualification)} onChange={listChange('education')} />
        </>}
      </section>

      <section>
        <h4>4. Skills and preferences</h4>
        <div className="grid">
          <Field label="Short introduction" wide area rows={2} maxLength={MAX_ABOUT} hint={`30 to ${MAX_ABOUT} characters. ${form.introduction.length} used.`} {...p('introduction')} />
          <Field label="Skills" wide placeholder="Such as AutoCAD, machine maintenance, Python" maxLength={MAX_ABOUT} hint={`Up to ${MAX_SKILLS} skills, with a comma between them. ${countSkills(form.skills)} of ${MAX_SKILLS} skills, ${form.skills.length} of ${MAX_ABOUT} characters used.`} {...p('skills')} />
          <Field label="Preferred department" options={DEPARTMENTS} {...p('department')} />
          {form.department === 'Other Departments' && <Field label="Which department?" maxLength={80} {...p('otherDepartment')} />}
          <Field label="When can you join?" options={JOIN_BY} {...p('joinBy')} />
          <YesNo label="Can you work on site at the plant or quarry?" {...p('siteWork')} />
        </div>
      </section>

      <section>
        <h4>5. Statement of purpose</h4>
        <Field label="Statement of purpose" placeholder="Such as: Learn on site and become a planner" maxLength={MAX_PURPOSE} hint={`Why do you want to join us? ${form.purpose.length} of ${MAX_PURPOSE} characters used.`} {...p('purpose')} />
      </section>

      <section>
        <h4>6. Upload resume</h4>
        {saved && !file && <p className="notice">Your earlier answers are still here. Choose your resume again.</p>}
        <ResumeUpload file={file} error={errors.resume} onFile={(f) => {
          const bad = checkFile(f)
          setFile(bad ? null : f)
          setMessage('')
          setErrors(({ resume, ...rest }) => (bad ? { ...rest, resume: bad } : rest))
          if (bad) { readCount.current++; setReading('') } else fillFrom(f)
        }} />
        <div role="status">
          {!file && !reading && <p className="hint">Upload a PDF or DOCX and we will fill in any boxes you left empty.</p>}
          {reading === 'busy' && <p className="notice fill">Reading your resume</p>}
          {reading === 'ok' && <div className="notice fill"><strong>We filled in these details from your resume:</strong><p>{[...auto].map((n) => FILLED[n]).filter(Boolean).join(', ')}.</p><p>They may not all be right. Check each one above.</p></div>}
          {reading === 'none' && <p className="notice fill">Your resume is attached, but we could not read its text. It may be a scanned image. Please type your details above.</p>}
          {reading === 'doc' && <p className="notice fill">Your resume is attached. Details cannot be read from older .doc files, so please type them, or upload a PDF or DOCX instead.</p>}
        </div>
      </section>

      <section>
        <div className="field">
          <label className="check">
            <input id="consent" type="checkbox" checked={form.consent} aria-invalid={errors.consent ? true : undefined} aria-describedby={errors.consent ? 'consent-error' : undefined} onChange={(e) => set('consent', e.target.checked)} />
            My details and resume are true and correct. Kannan Infra Projects may store them and contact me about jobs.
          </label>
          {errors.consent && <p className="error" id="consent-error">{errors.consent}</p>}
        </div>
        <p className="hint">False or missing information may lead to rejection. Applying does not guarantee an interview or a job.</p>
        {TURNSTILE_SITE_KEY && <Turnstile onToken={onToken} resetKey={attempt} />}
      </section>

      <div className="trap" aria-hidden="true"><label>Website<input tabIndex={-1} autoComplete="off" value={form.website} onChange={(e) => setForm({ ...form, website: e.target.value })} /></label></div>
      <p className="message" role="alert">{message}</p>
      <button className="button submit" disabled={sending || reading === 'busy'}>{sending ? 'Submitting, please wait' : 'Submit application'}</button>
      <p className="hint saved">Your answers stay in this tab until you submit or close it.</p>
    </form>
  )
}
