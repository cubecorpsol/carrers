import test from 'node:test'
import assert from 'node:assert/strict'
import { loadBackend } from './gas-mock.mjs'

const PASSWORD = 'only-for-this-test'
const ready = () => { const b = loadBackend(); b.props.set('ADMIN_PASSWORD', PASSWORD); b.ctx.console.log = () => {}; return b }
const login = (b, id = 'admin', password = PASSWORD) => b.post({ action: 'adminLogin', id, password })

test('no password set: nobody can log in', () => {
  const b = loadBackend()
  assert.equal(login(b, 'admin', '').code, 'ADMIN_OFF')
})
test('login works, and the plain password is deleted', () => {
  const b = ready(), out = login(b)
  assert.ok(out.ok && out.token.length === 72)
  assert.equal(b.props.has('ADMIN_PASSWORD'), false)
  assert.ok(![...b.props.values(), ...b.cache.values(), ...b.cache.keys()].some((v) => String(v).includes(PASSWORD) || String(v).includes(out.token)))
  assert.equal(login(b, ' Admin ').ok, true)
})
test('data and resumes need a login', () => {
  const b = ready(), { token } = login(b)
  for (const t of [undefined, '', 'x'.repeat(72), null, {}, token.slice(1) + 'a']) for (const action of ['adminData', 'adminResume', 'adminLogout', 'adminOther']) assert.deepEqual(b.post({ action, token: t, candidateId: 'KIPI-2026-00001' }), { ok: false, code: 'LOGIN' })
  const d = b.post({ action: 'adminData', token })
  assert.equal(d.jobs.rows.length, 1); assert.equal(d.candidates.headers[0], 'Candidate ID'); assert.equal(d.candidates.rows.length, 0)
  b.post({ action: 'adminLogout', token })
  assert.equal(b.post({ action: 'adminData', token }).code, 'LOGIN')
})
test('wrong logins are paused, even with the right password', () => {
  const b = ready()
  for (let i = 0; i < 8; i++) assert.equal(login(b, i % 2 ? 'admin' : 'other', i % 2 ? 'wrong' : PASSWORD).code, 'WRONG')
  assert.equal(login(b).code, 'LOCKED')
})
test('a new password logs everybody out', () => {
  const b = ready(), { token } = login(b)
  b.props.set('ADMIN_PASSWORD', 'another-one')
  assert.equal(b.post({ action: 'adminData', token }).code, 'LOGIN')
  assert.equal(login(b).code, 'WRONG'); assert.equal(login(b, 'admin', 'another-one').ok, true)
  assert.equal(b.post({ action: 'adminData', token }).code, 'LOGIN')
})
test('a resume is found only through its candidate', () => {
  const b = ready(), { token } = login(b)
  b.sheets.Candidates.rows.push(['KIPI-2026-00001', ...Array(30).fill(''), 'FILE1', '', '', '', ''])
  b.files.push({ id: 'FILE1', getName: () => 'a.pdf', isTrashed: () => b.files[0].trashed, getBlob: () => ({ getBytes: () => [37, 80, -1] }) })
  const r = b.post({ action: 'adminResume', token, candidateId: 'KIPI-2026-00001' })
  assert.deepEqual([...Buffer.from(r.data, 'base64')], [37, 80, 255])
  for (const candidateId of ['FILE1', '', undefined, 'Candidate ID']) assert.equal(b.post({ action: 'adminResume', token, candidateId }).code, 'NOT_FOUND')
  b.files[0].trashed = true
  assert.equal(b.post({ action: 'adminResume', token, candidateId: 'KIPI-2026-00001' }).code, 'NOT_FOUND')
})
