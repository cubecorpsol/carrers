import test from 'node:test'
import assert from 'node:assert/strict'
import { unzipSync, strFromU8 } from 'fflate'
import { makeXlsx } from '../src/lib/xlsx.js'

test('the Excel file keeps text as text', () => {
  const headers = Array.from({ length: 30 }, (_, i) => `H${i}`)
  const z = unzipSync(makeXlsx([{ name: 'A & B', headers, rows: [['=1+1', '<b>"x"&', '0987', 'தமிழ்\u0001']] }]))
  const s = strFromU8(z['xl/worksheets/sheet1.xml'])
  assert.ok(s.includes('>=1+1<') && !s.includes('<f>') && s.includes('&lt;b&gt;&quot;x&quot;&amp;') && s.includes('>0987<') && s.includes('>தமிழ்<') && s.includes('r="AD1"'))
})
