import fs from 'node:fs'
import test from 'node:test'
import assert from 'node:assert/strict'
import * as front from '../src/config.js'
import { loadBackend } from './gas-mock.mjs'

const b64 = (head, n = 2000) => Buffer.concat([Buffer.from(head, 'hex'), Buffer.alloc(n, 65)]).toString('base64')
const PDF = b64('25504446')
let n = 0
const person = () => { n++; return { mobile: `98765${String(10000 + n)}`, email: `test${n}@example.com` } }
const good = (over = {}) => ({
  submissionId: crypto.randomUUID(), firstName: 'Test', lastName: 'K', fatherName: 'Parent', dob: '2000-02-29', gender: 'Female', ...person(), relocate: 'Yes',
  currentCity: 'Erode', street: '12 Test Street', area: 'Periyar Nagar', town: 'Erode', state: 'Tamil Nadu', pin: '638001', highestQualification: "Bachelor's degree", isStudent: 'No', gradYear: '', jobId: '', siteWork: 'Yes', joinBy: 'Immediately', department: 'Civil Engineering',
  introduction: 'I am a civil engineer who likes site work.', skills: 'AutoCAD', candidateType: 'Fresher', purpose: 'Learn on site and grow', consent: true, website: '',
  education: [{ institution: 'A', qualification: 'B.E.', specialization: 'Civil', fromYear: '2017', toYear: '2021', score: '8.2', scoreType: 'CGPA' }, { institution: 'B', qualification: 'HSC', specialization: '', fromYear: '2015', toYear: '2017', score: '91', scoreType: 'Percentage' }],
  resume: { name: 'cv.pdf', data: PDF }, ...over,
})

test('browser and backend lists and limits match', () => {
  const { lists } = loadBackend().ctx
  for (const k of ['GENDERS', 'YES_NO', 'CANDIDATE_TYPES', 'JOIN_BY', 'STATES', 'LOCATION_CHECKS', 'QUALIFICATIONS', 'NEEDS_DEGREE', 'DEPARTMENTS']) assert.deepEqual([...lists[k]], front[k])
  for (const k of ['MIN_AGE', 'MAX_EDUCATION', 'MAX_FILE_BYTES', 'MAX_EXPERIENCE', 'MAX_PURPOSE', 'MAX_SKILLS', 'MAX_ABOUT']) assert.equal(lists.CONFIG[k], front[k])
})

test('saves the candidate, education rows and resume', () => {
  const b = loadBackend()
  const out = b.post(good({ mobile: '+91 98765 43210', email: 'Test@Example.com' }))
  assert.match(out.candidateId, /^KIPI-\d{4}-00001$/)
  const [head, row] = b.sheets.Candidates.rows
  const cell = (n) => row[head.indexOf(n)]
  assert.equal(cell('Mobile Number'), '9876543210')
  assert.equal(cell('Email Address'), 'test@example.com')
  assert.equal(cell('Willing to Relocate'), 'Yes')
  assert.equal(cell('Application Status'), 'New')
  assert.equal(cell('Resume File ID'), 'FILE1')
  assert.equal(b.sheets.Education.rows.length, 3)
  assert.equal(b.sheets.Education.rows[1][6], '8.2 CGPA')
  assert.equal(b.files.length, 1)
})

test('IDs are unique and rows grow past the sheet size', () => {
  const b = loadBackend()
  const ids = Array.from({ length: 12 }, () => b.post(good()).candidateId)
  assert.equal(new Set(ids).size, 12)
  assert.equal(b.sheets.Candidates.rows.length, 13)
})

test('refuses a second registration with the same mobile or email', () => {
  const b = loadBackend(), first = good()
  b.post(first)
  const sameMobile = b.post(good({ mobile: `+91 ${first.mobile}` }))
  assert.equal(sameMobile.code, 'DUPLICATE')
  assert.deepEqual(Object.keys(sameMobile.fields), ['mobile'])
  assert.deepEqual(Object.keys(b.post(good({ email: first.email.toUpperCase() })).fields), ['email'])
  assert.equal(b.sheets.Candidates.rows.length, 2)
  assert.equal(b.files.length, 1)
})

test('a retry returns the same ID without a second record', () => {
  const b = loadBackend(), body = good()
  assert.equal(b.post(body).candidateId, b.post(body).candidateId)
  assert.equal(b.sheets.Candidates.rows.length, 2)
})

test('formula text is stored as plain text', () => {
  const b = loadBackend()
  b.post(good({ skills: '=IMPORTXML("x")' }))
  assert.ok(b.sheets.Candidates.rows[1].includes('\'=IMPORTXML("x")'))
})

test('refuses bad input', () => {
  const b = loadBackend()
  const field = (over, name) => assert.ok(b.post(good(over)).fields?.[name], name)
  field({ dob: '2001-02-29' }, 'dob')
  field({ dob: `${new Date().getFullYear() - 10}-01-01` }, 'dob')
  field({ mobile: '12345' }, 'mobile')
  field({ mobile: '9999999999' }, 'mobile')
  field({ firstName: 'R2D2' }, 'firstName')
  field({ pin: '012345' }, 'pin')
  field({ state: 'Texas' }, 'state')
  field({ lastName: '' }, 'lastName')
  field({ isStudent: 'Yes', gradYear: '2010' }, 'gradYear')
  field({ siteWork: '' }, 'siteWork')
  field({ joinBy: 'Someday' }, 'joinBy')
  field({ education: [{ ...good().education[0], specialization: '' }] }, 'education.0.specialization')
  field({ introduction: 'Hi' }, 'introduction')
  field({ introduction: 'x'.repeat(101) }, 'introduction')
  field({ skills: 'x'.repeat(101) }, 'skills')
  field({ skills: 'a,b,c,d,e,f,g,h,i,j,k' }, 'skills')
  field({ highestQualification: 'Diploma' }, 'highestQualification')
  field({ relocate: '' }, 'relocate')
  const job = { company: 'Example Works', role: 'Engineer', fromYear: '2021', toYear: '2023', current: false, work: '' }
  const exp = (over, years = '2') => ({ candidateType: 'Experienced', experienceYears: years, experience: [{ ...job, ...over }] })
  field(exp({}, '30'), 'experienceYears')
  field({ ...exp({}), experience: [] }, 'experience')
  field(exp({ company: '' }), 'experience.0.company')
  field(exp({ toYear: '2019' }), 'experience.0.toYear')
  field(exp({ toYear: '' }), 'experience.0.toYear')
  field({ candidateType: '' }, 'candidateType')
  field({ purpose: 'x'.repeat(51) }, 'purpose')
  field({ area: '' }, 'area')
  field({ town: '12' }, 'town')
  field({ education: [good().education[0], good().education[0]] }, 'education.1.institution')
  field({ education: [{ ...good().education[0], fromYear: '1999' }] }, 'education.0.fromYear')
  field({ email: 'nope' }, 'email')
  field({ department: 'Made up' }, 'department')
  field({ department: 'Other Departments' }, 'otherDepartment')
  field({ consent: 'yes' }, 'consent')
  field({ education: [] }, 'education')
  field({ education: [{ ...good().education[0], toYear: '2010' }] }, 'education.0.toYear')
  field({ education: [{ ...good().education[0], score: '82' }] }, 'education.0.score')
  field({ education: [null] }, 'education.0.institution')
  field({ resume: { name: 'cv.exe', data: PDF } }, 'resume')
  field({ resume: { name: 'cv.pdf', data: b64('4d5a9000') } }, 'resume')
  field({ resume: { name: 'cv.pdf', data: b64('25504446', 5 * 1024 * 1024) } }, 'resume')
  assert.equal(b.post('not json').code, 'BAD_REQUEST')
  assert.equal(b.post(good({ website: 'spam' })).code, 'BAD_REQUEST')
  assert.equal(b.files.length, 0)
  assert.equal(b.sheets.Candidates.rows.length, 1)
})

test('accepts DOC and DOCX', () => {
  const b = loadBackend()
  assert.ok(b.post(good({ resume: { name: 'cv.doc', data: b64('d0cf11e0') } })).ok)
  assert.ok(b.post(good({ resume: { name: 'cv.DOCX', data: b64('504b0304') } })).ok)
})

test('a sheet failure leaves no partial record, and a retry works', () => {
  const b = loadBackend(), body = good()
  Object.assign(body, { candidateType: 'Experienced', experienceYears: '2', experience: [{ company: 'A', role: 'B', fromYear: '2021', toYear: '2023' }] })
  b.failOn.sheet = 'Candidates'
  assert.equal(b.post(body).code, 'SERVER')
  assert.equal(b.files[0].trashed, true)
  assert.equal(b.sheets.Education.rows.length, 1)
  assert.equal(b.sheets.Experience.rows.length, 1)
  b.failOn.sheet = null
  assert.ok(b.post(body).ok)
})

test('security check and daily limit', () => {
  const b = loadBackend()
  b.props.set('TURNSTILE_SECRET', 's')
  assert.equal(b.post(good()).code, 'CAPTCHA')
  assert.ok(b.post(good({ captchaToken: 'good' })).ok)
  b.props.set('DAY_COUNT', '500')
  assert.equal(b.post(good({ captchaToken: 'good' })).code, 'BUSY')
})

test('only open jobs are listed, and an application records its job', () => {
  const b = loadBackend()
  // setup() writes the same first opening that the site shows before it is connected
  const source = fs.readFileSync(new URL('../src/content.js', import.meta.url), 'utf8')
  const first = new Function(`return ${/FIRST_OPENING = (\{[\s\S]*?\n\})/.exec(source)[1]}`)()
  assert.deepEqual(b.get().jobs, [first])
  const row = (id, status, last) => [id, status, 'Plant Engineer', 'Mechanical Engineering', 'Chennimalai', 'Full time', 2, '0 to 2 years', new Date('2026-12-20T06:00:00Z'), last, 'Text', 'One\nTwo\n', 'Diploma', '']
  b.sheets.Jobs.max = 10
  b.sheets.Jobs.rows.push(row('J002', 'Open', '2099-01-31'), row('J003', 'Open', '2020-01-31'), row('J004', 'Closed', ''))
  const { jobs } = b.get()
  assert.deepEqual(jobs.map((j) => j.id), ['GET-001', 'J002'])
  assert.deepEqual(jobs[1].responsibilities, ['One', 'Two'])
  assert.equal(jobs[1].posted, '2026-12-20')
  assert.equal(b.post(good({ jobId: 'J003' })).code, 'JOB_CLOSED')
  assert.ok(b.post(good({ jobId: 'J002', department: 'EEE' })).ok)
  const [head, saved] = b.sheets.Candidates.rows
  assert.equal(saved[head.indexOf('Job Title')], 'Plant Engineer')
  assert.equal(saved[head.indexOf('Department')], 'EEE')
})

test('experience records are saved in their own sheet', () => {
  const b = loadBackend()
  const out = b.post(good({ candidateType: 'Experienced', experienceYears: '4', experience: [{ company: 'One', role: 'Engineer', fromYear: '2023', toYear: '', current: true, work: 'Tests' }, { company: 'Two', role: 'Trainee', fromYear: '2021', toYear: '2023', current: false, work: '' }] }))
  assert.ok(out.ok)
  assert.deepEqual(b.sheets.Experience.rows.slice(1).map((x) => [...x]), [[out.candidateId, 'One', 'Engineer', '2023', 'Present', 'Tests'], [out.candidateId, 'Two', 'Trainee', '2021', '2023', '']])
})

test('a position becomes an address, is cached and is not saved', () => {
  const b = loadBackend()
  const r = b.post({ action: 'locate', lat: 11.341, lng: 77.7172 })
  assert.deepEqual(r.address, { currentCity: 'Erode', street: '12, Temple Street', area: 'Periyar Nagar', town: 'Erode', state: 'Tamil Nadu', pin: '638001' })
  b.post({ action: 'locate', lat: 11.341, lng: 77.7172 })
  assert.equal(b.ctx.lookups, 1)
  assert.equal(b.post({ action: 'locate', lat: 'x', lng: 1 }).code, 'BAD_REQUEST')
  assert.equal(b.post({ action: 'locate', lat: 0, lng: 1 }).code, 'NOT_FOUND')
  b.props.set('LOOKUP_COUNT', '900')
  assert.equal(b.post({ action: 'locate', lat: 12, lng: 77 }).code, 'BUSY')
  assert.equal(b.sheets.Candidates.rows.length, 1)
})

test('saves the location result, and adds the column to an older sheet', () => {
  const b = loadBackend(), s = b.sheets.Candidates
  s.rows[0] = s.rows[0].slice(0, -1); s.cols = s.rows[0].length
  b.post(good({ locationCheck: 'Matched' })); b.post(good({ locationCheck: '=HACK()' }))
  const i = s.rows[0].indexOf('Location Check')
  assert.equal(i, b.ctx.lists.CANDIDATE_HEADERS.length - 1)
  assert.deepEqual(s.rows.slice(1).map((r) => r[i]), ['Matched', 'Not checked'])
})

test('setup shows the Excel link, and running it again changes nothing', () => {
  const b = loadBackend(), log = []
  b.ctx.console.log = (t) => log.push(t)
  b.post(good()); b.ctx.setup()
  assert.ok(log.includes('Download as Excel: https://docs.google.com/spreadsheets/d/SHEET/export?format=xlsx'))
  assert.equal(b.sheets.Candidates.rows.length, 2)
})

test('testSave saves, reports and cleans up, and shows the reason when it fails', () => {
  const b = loadBackend(), log = []
  b.post(good())
  b.ctx.console.log = (t) => log.push(t)
  b.ctx.testSave()
  assert.ok(log.some((t) => t.startsWith('SAVING WORKS')))
  assert.equal(b.sheets.Candidates.rows.length, 2); assert.equal(b.sheets.Education.rows.length, 3); assert.equal(b.files.at(-1).trashed, true); assert.equal(b.files[0].trashed, false)
  b.failOn.sheet = 'Candidates'
  assert.throws(() => b.ctx.testSave(), /Simulated sheet failure/)
  b.failOn.sheet = null; b.props.set('TURNSTILE_SECRET', 'x'); log.length = 0
  b.ctx.testSave()
  assert.ok(log.some((t) => t.includes('CAPTCHA')))
})
