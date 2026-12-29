import { API_URL } from '../config.js'

const MESSAGES = {
  WRONG: 'The ID or password is wrong.',
  LOCKED: 'Too many wrong tries. Wait 15 minutes, then try again.',
  ADMIN_OFF: 'No admin password is set yet. Add ADMIN_PASSWORD in Apps Script, under Project Settings > Script properties.',
  LOGIN: 'You were logged out. Log in again.',
  NOT_FOUND: 'The resume was not found in Google Drive. It may have been deleted.',
  BAD_REQUEST: 'The Google backend is an older version. Deploy the newest Code.gs as a new version.',
  SERVER: 'Google could not answer. Wait a moment, then try again.',
}

export async function adminCall(action, body = {}) {
  if (!API_URL) return { ok: false, code: 'OFFLINE', message: 'This copy of the site is not connected to Google.' }
  try {
    const res = await fetch(API_URL, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ action, ...body }), signal: AbortSignal.timeout?.(90000) })
    const out = await res.json()
    return out.ok ? out : { ...out, message: MESSAGES[out.code] || `Something went wrong. (Error: ${out.code})` }
  } catch { return { ok: false, code: 'NETWORK', message: 'Google did not answer. Check your connection, then try again.' } }
}

export const toObjects = ({ headers, rows }) => rows.map((r) => Object.fromEntries(headers.map((h, i) => [h, show(r[i])])))
// The backend puts ' before text that starts like a formula. It is not part of the answer.
const show = (v) => String(v ?? '').replace(/^'(?=\s*[=+\-@])/, '')
export const today = (back = 0) => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(new Date(Date.now() - back * 86400000))
export const toBytes = (base64) => Uint8Array.from(atob(base64), (c) => c.charCodeAt(0))
export function save(blob, name) {
  const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(blob), download: name })
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 60000)
}
