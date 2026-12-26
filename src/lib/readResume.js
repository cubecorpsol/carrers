// Turns a PDF or DOCX into text inside the browser. Nothing is uploaded here.
async function pdfText(buffer) {
  const [pdfjs, worker] = await Promise.all([import('pdfjs-dist/legacy/build/pdf.mjs'), import('pdfjs-dist/legacy/build/pdf.worker.mjs')])
  globalThis.pdfjsWorker = worker // runs without a separate worker file
  const task = pdfjs.getDocument({ data: buffer, verbosity: 0 })
  const pdf = await task.promise
  let text = ''
  const big = [] // the largest text on page 1 is usually the name
  for (let n = 1; n <= Math.min(pdf.numPages, 6); n++) {
    const { items } = await (await pdf.getPage(n)).getTextContent()
    let last = null
    for (const it of items) {
      if (it.str === undefined) continue
      const [, , , , x, y] = it.transform
      const h = it.height || last?.h || 10
      if (it.str.trim()) {
        if (last) {
          const gap = x - last.end
          if (Math.abs(y - last.y) > h * 0.5) text += '\n'
          else if (gap > h * 0.7 || gap < -h) text += '\t'
          else if (gap > h * 0.12 && !text.endsWith(' ')) text += ' '
        }
        text += it.str
        if (n === 1) big.push([Math.round(h), Math.round(y), it.str])
        last = { y, h, end: x + it.width }
      } else if (last && !it.hasEOL && !/\s$/.test(text)) text += ' '
    }
    text += '\n'
  }
  task.destroy()
  const size = Math.max(0, ...big.map((b) => b[0]))
  const row = big.find((b) => b[0] === size)?.[1]
  return { text, title: big.filter((b) => b[0] === size && b[1] === row).map((b) => b[2]).join(' ') }
}

async function docxText(buffer) {
  const { unzipSync, strFromU8 } = await import('fflate')
  const parts = unzipSync(new Uint8Array(buffer), { filter: (f) => /^word\/(document|header\d*)\.xml$/.test(f.name) && f.originalSize < 20e6 })
  const names = Object.keys(parts).sort((a, b) => b.includes('header') - a.includes('header'))
  return names.map((name) => {
    const doc = new DOMParser().parseFromString(strFromU8(parts[name]), 'application/xml')
    const read = (p) => [...p.getElementsByTagName('*')].map((n) => (n.nodeName === 'w:t' ? n.textContent : n.nodeName === 'w:tab' && n.parentNode.nodeName === 'w:r' ? '\t' : n.nodeName === 'w:br' ? '\n' : '')).join('')
    const rows = new Set()
    let text = ''
    for (const p of doc.getElementsByTagName('w:p')) {
      const row = p.closest('w\\:tr')
      if (!row) text += `${read(p)}\n`
      else if (!rows.has(row)) {
        rows.add(row)
        text += `${[...row.children].filter((c) => c.nodeName === 'w:tc').map((c) => [...c.getElementsByTagName('w:p')].map(read).join('\n')).join('\t')}\n`
      }
    }
    return text
  }).join('\n')
}

// Returns { status: 'ok' | 'none' | 'doc', details }
export async function readResume(file) {
  if (/\.doc$/i.test(file.name)) return { status: 'doc', details: {} }
  try {
    const buffer = await file.arrayBuffer()
    const { text, title } = /\.pdf$/i.test(file.name) ? await pdfText(buffer) : { text: await docxText(buffer), title: '' }
    const { parseResume } = await import('./parseResume.js')
    const details = text.trim().length > 40 ? parseResume(text, title) : {}
    return { status: Object.keys(details).length ? 'ok' : 'none', details }
  } catch (err) {
    console.warn('Resume could not be read', err)
    return { status: 'none', details: {} }
  }
}
