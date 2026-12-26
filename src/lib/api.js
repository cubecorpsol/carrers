import { API_URL } from '../config.js'

const MESSAGES = {
  VALIDATION: 'Some details need correcting. Check the highlighted fields and submit again.',
  DUPLICATE: 'You are already registered with these details. Each person can register once.',
  JOB_CLOSED: 'This job has closed. Choose “Apply without choosing a job” above, then submit again.',
  CAPTCHA: 'The security check did not pass. Complete it again, then submit.',
  IN_PROGRESS: 'Your registration is still being saved. Wait one minute, then press Submit again. You will not be registered twice.',
  BUSY: 'We have reached today’s registration limit. Register again tomorrow.',
}

const toBase64 = (file) => new Promise((resolve, reject) => {
  const r = new FileReader()
  r.onload = () => resolve(String(r.result).split(',')[1])
  r.onerror = () => reject(new Error('read'))
  r.readAsDataURL(file)
})

const fail = (message, extra = {}) => ({ ok: false, message, ...extra })

export async function registerCandidate(form, file, submissionId, captchaToken) {
  if (!API_URL) return fail('Applications are not open yet, so nothing was sent. Please try again later or write to info@kipipl.com.')

  let data
  try { data = await toBase64(file) } catch { return fail('Your resume could not be read. Choose the file again.') }

  const ctrl = new AbortController()
  const timer = setTimeout(() => ctrl.abort(), 120000)
  try {
    const res = await fetch(API_URL, {
      method: 'POST',
      // text/plain avoids a CORS preflight, which Apps Script cannot answer.
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({ ...form, submissionId, captchaToken, resume: { name: file.name, data } }),
      signal: ctrl.signal,
    })
    const out = await res.json()
    if (out.ok) return out
    return fail(MESSAGES[out.code] || `Your registration was not saved. Wait a moment, then submit again. (Error: ${out.code || 'UNKNOWN'})`, { fields: out.fields })
  } catch (err) {
    // ADDRESS: something answered, but not our backend (wrong URL, or access is not "Anyone"). BLOCKED: no answer at all.
    const why = err.name === 'AbortError' ? 'TIMEOUT' : err instanceof SyntaxError ? 'ADDRESS' : 'BLOCKED'
    return fail(`We could not confirm your registration. Check your connection, then press Submit again. You will not be registered twice. (Error: ${why})`)
  } finally {
    clearTimeout(timer)
  }
}

// Asks the backend for the address at a position. The position is used once and not stored in the spreadsheet.
export async function findAddress(lat, lng) {
  if (!API_URL) return { ok: false, code: 'OFFLINE' }
  try {
    const res = await fetch(API_URL, { signal: AbortSignal.timeout?.(12000), method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ action: 'locate', lat, lng }) })
    return await res.json()
  } catch { return { ok: false } }
}
