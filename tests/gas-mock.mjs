// Minimal stand-ins for Google's services, so Code.gs can run on this computer.
import fs from 'node:fs'
import vm from 'node:vm'
import { createHmac } from 'node:crypto'

export function loadBackend() {
  const props = new Map(), cache = new Map(), files = [], sheets = {}
  const failOn = { sheet: null }
  const makeSheet = (name) => {
    const s = {
      name, rows: [], max: 3, cols: 26,
      setName(n) { delete sheets[s.name]; s.name = n; sheets[n] = s; return s },
      setFrozenRows() {}, getLastRow: () => s.rows.length, getMaxRows: () => s.max,
      getMaxColumns: () => s.cols, insertColumnsAfter(_, n) { s.cols += n }, getLastColumn: () => Math.max(0, ...s.rows.map((r) => r.length)), insertRowsAfter(_, n) { s.max += n }, deleteRows(a, n) { s.rows.splice(a - 1, n) },
      getRange(r, c, h, w) {
        if (r + h - 1 > s.max || c + w - 1 > s.cols) throw new Error('Range is outside the sheet')
        const range = {
          setNumberFormat: () => range, setBackground: () => range, createFilter() {}, setFontWeight: () => range,
          getValues: () => s.rows.slice(r - 1, r - 1 + h).map((x) => x.slice(c - 1, c - 1 + w)),
          setValues(v) {
            if (failOn.sheet === s.name) throw new Error('Simulated sheet failure')
            if (v.length !== h || v.some((x) => x.length !== w)) throw new Error('Size mismatch')
            v.forEach((x, i) => { const row = (s.rows[r - 1 + i] ||= []); x.forEach((y, j) => { row[c - 1 + j] = y }) }); return range
          },
        }
        return range
      },
    }
    return (sheets[name] = s)
  }
  const ss = { getSheets: () => [sheets.Sheet1], insertSheet: makeSheet, getSheetByName: (n) => sheets[n], getId: () => 'SHEET', getUrl: () => 'https://sheet' }
  const folder = {
    getId: () => 'FOLDER', getUrl: () => 'https://folder',
    createFile(blob) { const f = { ...blob, id: `FILE${files.length + 1}`, trashed: false, getId: () => f.id, getUrl: () => `https://drive/${f.id}`, setTrashed(v) { f.trashed = v }, isTrashed: () => f.trashed, getName: () => f.name, getBlob: () => ({ getBytes: () => f.bytes }) }; files.push(f); return f },
  }
  const store = { getProperty: (k) => props.get(k) ?? null, deleteProperty: (k) => props.delete(k), setProperties: (o) => Object.entries(o).forEach(([k, v]) => props.set(k, v)) }
  const ctx = vm.createContext({
    console: { log() {}, error() {}, warn() {} },
    PropertiesService: { getScriptProperties: () => store },
    CacheService: { getScriptCache: () => ({ get: (k) => cache.get(k) ?? null, put: (k, v) => cache.set(k, v), remove: (k) => cache.delete(k) }) },
    LockService: { getScriptLock: () => ({ waitLock() {}, releaseLock() {} }) },
    SpreadsheetApp: { create: () => { makeSheet('Sheet1'); return ss }, openById: () => ss, flush() {} },
    DriveApp: { createFolder: () => folder, getFolderById: () => folder, getFileById: (id) => files.find((f) => f.id === id) },
    ContentService: { MimeType: { JSON: 'json' }, createTextOutput: (t) => ({ text: t, setMimeType() { return this } }) },
    Maps: { newGeocoder: () => { const g = { setRegion: () => g, setLanguage: () => g, reverseGeocode: (lat) => {
      ctx.lookups = (ctx.lookups || 0) + 1
      if (ctx.geo) return { results: ctx.geo }
      const c = (long_name, ...types) => ({ long_name, types })
      return { results: lat === 0 ? [] : [
        { formatted_address: '12, Temple Street, Periyar Nagar, Erode, Tamil Nadu 638001, India', address_components: [c('12', 'premise'), c('Temple Street', 'route'), c('Periyar Nagar', 'sublocality', 'sublocality_level_1'), c('Erode', 'locality'), c('Erode', 'administrative_area_level_3'), c('Erode', 'administrative_area_level_2'), c('Tamil Nadu', 'administrative_area_level_1')] },
        { formatted_address: 'Erode, Tamil Nadu 638001', address_components: [c('638001', 'postal_code')] }] }
    } }; return g } },
    UrlFetchApp: { fetch: (_, o) => ({ getContentText: () => JSON.stringify({ success: o.payload.response === 'good' }) }) },
    Utilities: {
      getUuid: () => crypto.randomUUID(), computeHmacSha256Signature: (t, k) => [...new Int8Array(createHmac('sha256', k).update(t).digest())], base64Encode: (b) => Buffer.from(Uint8Array.from(b)).toString('base64'),
      base64Decode: (s) => { if (!/^[A-Za-z0-9+/=]+$/.test(s)) throw new Error('bad'); return [...new Int8Array(Buffer.from(s, 'base64'))] },
      newBlob: (bytes, type, name) => ({ bytes, type, name }),
      formatDate: (d, tz, f) => { const s = new Intl.DateTimeFormat('sv-SE', { timeZone: tz, dateStyle: 'short', timeStyle: 'medium' }).format(d); return f.length === 10 ? s.slice(0, 10) : s },
    },
  })
  const src = fs.readFileSync(new URL('../apps-script/Code.gs', import.meta.url), 'utf8')
  vm.runInContext(src + '\n;globalThis.lists = { GENDERS, YES_NO, CANDIDATE_TYPES, JOIN_BY, STATES, LOCATION_CHECKS, QUALIFICATIONS, NEEDS_DEGREE, DEPARTMENTS, CONFIG, CANDIDATE_HEADERS }', ctx)
  ctx.setup()
  const post = (body) => JSON.parse(ctx.doPost({ postData: { contents: typeof body === 'string' ? body : JSON.stringify(body) } }).text)
  const get = () => JSON.parse(ctx.doGet().text)
  return { ctx, post, get, props, cache, files, sheets, failOn }
}
