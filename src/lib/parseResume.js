// Finds application details in plain resume text. It uses rules, not AI, so the candidate must check the result.
import { STATES, MAX_ABOUT, MAX_SKILLS, countSkills } from '../config.js'

// Cuts at the end of a word
const shorten = (text, max) => (text.length <= max ? text : text.slice(0, max + 1).replace(/\s+\S*$/, '').slice(0, max).replace(/[,;:\s]+$/, ''))

const HEADINGS = {
  intro: /^(career\s+|professional\s+)?(objective|summary|profile|profile summary|about me|about)$/i,
  skills: /^(technical\s+|key\s+|core\s+|professional\s+|soft\s+|my\s+)?(skills?|skill set|competenc(y|ies)|technical expertise|skills? (and|&) (tools|abilities|expertise))$/i,
  experience: /^(work|professional|employment|industrial?|job)?\s*(experience|history|work history|employment)s?$/i,
  education: /^(education(al)?|academic|academics)(\s+(details?|qualifications?|background|history|profile|qualification details))?$|^qualifications?$/i,
  other: /^(projects?|academic projects?|personal projects?|internships?|certifications?|certificates?|courses|achievements?|awards?|honou?rs|languages?( known)?|hobbies|interests|area of interests?|areas? of interest|strengths?|personal (details?|information|profile|data)|contact( details| me| information)?|declaration|references?|activities|extra[- ]?curricular( activities)?|co-?curricular( activities)?|workshops?|publications?|publications? and .*|tools|links|in-?plant training|trainings?|volunteer.*)$/i,
}
const LABEL = /^(name|father'?s?\s*name|mother'?s?\s*name|date of birth|d\.?o\.?b\.?|gender|sex|address|permanent address|email|e-mail|mail|phone|mobile|contact|nationality|marital status|languages?( known)?|religion|linkedin|github|place|date|blood group)\b.*?[:\-–]/i
const PERSONAL = /^(name|father'?’?s?\s*name|mother'?’?s?\s*name|date of birth|d\.?\s?o\.?\s?b\b\.?|gender|sex|nationality|marital status|religion|blood group|(permanent |present |current )?address)\s*[:\-–]/i
const SCHOOL = /\b(college|university|institute|institution|school|polytechnic|vidyalaya|vidhyalaya|academy|matriculation|matric)\b/i

// [pattern, level, school level]. Short forms are matched in capitals only, so "me" and "be" in a sentence are ignored.
const DEGREES = [
  [/\bPh\.?\s?D\b\.?|\bDoctorate\b/, 'Doctorate'],
  [/\bM\.?\s?E\b\.?|\bM\.?\s?Tech\b\.?|\bM\.?\s?Sc\b\.?|\bM\.?C\.?A\b\.?|\bM\.?B\.?A\b\.?|\bM\.?\s?Com\b\.?|\bM\.A\b\.?|\bMaster(?:'s|s)?(?: of [A-Z]\w+)?/, "Master's degree"],
  [/\bB\.?\s?E\b\.?|\bB\.?\s?TECH\b\.?|\bB\.?\s?Tech\b\.?|\bB\.?\s?Sc\b\.?|\bB\.?C\.?A\b\.?|\bB\.?B\.?A\b\.?|\bB\.?\s?Com\b\.?|\bB\.A\b\.?|\bBachelor(?:'s|s)?(?: of [A-Z]\w+)?/, "Bachelor's degree"],
  [/\bDiploma\b/i, 'Diploma'],
  [/\bI\.?T\.?I\b\.?/, 'ITI'],
  [/\bH\.?S\.?C\b\.?|\bHigher Secondary\b(?!\s+School\b(?!\s+(?:Leaving|Certificate)))|\b12\s?th\b|\bXII\b|\bPlus Two\b/i, '12th / HSC', true],
  [/\bS\.?S\.?L\.?C\b\.?|\b10\s?th\b|(?<!Higher )\bSecondary School (?:Leaving|Certificate|Education)\b|\bS\.S\.C\b\.?/i, '10th / SSLC', true],
]
const RANK = ["Master's degree", "Bachelor's degree"] // the levels in the form

const MONTHS = 'jan feb mar apr may jun jul aug sep oct nov dec'.split(' ')
const tidy = (s) => s.replace(/\s+/g, ' ').replace(/^[\s,.:;|–—•-]+|[\s,;:|–—•-]+$/g, '').trim()
const bullet = (s) => s.replace(/^[\s•●▪◦‣➢➤✓*·○■\uf000-\uf0ff-]+/, '')
const titleCase = (s) => (s === s.toUpperCase() ? s.toLowerCase().replace(/(^|[\s.'-])\p{L}/gu, (c) => c.toUpperCase()) : s)

function heading(line) {
  const s = tidy(bullet(line)).replace(/[:_]+$/, '').trim()
  if (!s || s.length > 45) return ''
  return Object.keys(HEADINGS).find((k) => HEADINGS[k].test(s)) || ''
}

function sections(lines, title) {
  const out = { top: [], intro: [], skills: [], experience: [], education: [], other: [] }
  let now = 'top'
  for (const line of lines) {
    // A side column often comes first, so the name can appear in the middle of the text.
    if (title && tidy(line) === title) now = 'top'
    if (PERSONAL.test(bullet(line))) now = 'other'
    const h = heading(line)
    if (h) { now = h; continue }
    const inline = /^([A-Za-z ]{4,30}):\s*(.+)$/.exec(bullet(line)) // "Skills: Python, SQL"
    const k = inline && heading(inline[1])
    if (k && k !== 'other' && now !== 'skills') { out[k].push(inline[2]); continue }
    out[now].push(line)
  }
  return out
}

function date(s) {
  let m = /\b(\d{1,2})\s*[/.-]\s*(\d{1,2})\s*[/.-]\s*(\d{4})\b/.exec(s)
  let d, mo, y
  if (m) [, d, mo, y] = m.map(Number)
  else if ((m = /\b(\d{1,2})(?:st|nd|rd|th)?[\s,.-]*([A-Za-z]{3,9})[\s,.-]*(\d{4})\b/.exec(s))) { d = +m[1]; mo = MONTHS.indexOf(m[2].slice(0, 3).toLowerCase()) + 1; y = +m[3] }
  else if ((m = /\b([A-Za-z]{3,9})\s+(\d{1,2})(?:st|nd|rd|th)?,?\s+(\d{4})\b/.exec(s))) { d = +m[2]; mo = MONTHS.indexOf(m[1].slice(0, 3).toLowerCase()) + 1; y = +m[3] }
  if (!d || !mo || mo > 12 || d > 31) return ''
  return `${y}-${String(mo).padStart(2, '0')}-${String(d).padStart(2, '0')}`
}

function label(lines, pattern) {
  for (let i = 0; i < lines.length; i++) {
    const m = pattern.exec(bullet(lines[i]))
    if (!m) continue
    const rest = tidy(bullet(lines[i]).slice(m[0].length))
    return { value: rest || tidy(lines[i + 1] || ''), index: rest ? i : i + 1 }
  }
  return null
}

const JOB_WORD = /\b(resume|curriculum|vitae|bio-?data|cv|engineer|engineering|developer|student|fresher|designer|manager|analyst|technician|intern|trainee|address|india|street|nagar|college|university)\b/i
const looksLikeName = (s) => /^[\p{L}.' ]{3,40}$/u.test(s) && s.split(/[\s.]+/).filter(Boolean).length <= 4 && !heading(s) && !JOB_WORD.test(s) && !STATES.includes(s)

function name(lines, title) {
  const labelled = label(lines, /^(full\s+|candidate\s+)?name\s*[:\-–]/i)
  const full = labelled?.value || (looksLikeName(title) ? title : lines.slice(0, 8).map((l) => tidy(l.split('\t')[0])).find(looksLikeName))
  if (!full || !/^[\p{L}\p{M}.'’ -]+$/u.test(full)) return {}
  const parts = full.replace(/\./g, '. ').split(/\s+/).map((p) => p.replace(/\.$/, '')).filter(Boolean)
  if (parts.length === 1) return { firstName: titleCase(parts[0]) }
  // "A. Priya" and "S K Ravi": the initials belong after the name.
  let initials = 0
  while (initials < parts.length - 1 && parts[initials].length === 1) initials++
  const first = initials ? parts.slice(initials) : parts.slice(0, parts.findIndex((p, i) => i > 0 && p.length === 1) > 0 ? parts.findIndex((p, i) => i > 0 && p.length === 1) : -1)
  const last = initials ? parts.slice(0, initials) : parts.slice(first.length)
  return { firstName: titleCase(first.join(' ')), lastName: last.join(' ').length <= 3 ? last.join(' ').toUpperCase() : titleCase(last.join(' ')) }
}

function address(lines) {
  const pinOf = (s) => /(?:^|[^\d+])([1-9]\d{2}\s?\d{3})(?!\s?\d)/.exec(s)?.[1].replace(/\s/g, '')
  const found = label(lines, /^((permanent|present|current|residential|communication)\s+)?address\s*[:\-–]?\s*(?=$|\S)/i)
  const out = {}
  let text = ''
  if (found) {
    const parts = [found.value]
    for (let i = found.index + 1; i < Math.min(lines.length, found.index + 5) && !pinOf(parts.join(' ')); i++) {
      if (!lines[i].trim() || heading(lines[i]) || LABEL.test(bullet(lines[i])) || /@|https?:/.test(lines[i])) break
      parts.push(tidy(lines[i]))
    }
    text = parts.join(', ')
  } else {
    // A line near the top such as "Erode, Tamil Nadu 638001"
    text = lines.slice(0, 12).flatMap((l) => l.split(/\t|\|/)).find((s) => STATES.some((n) => s.toLowerCase().includes(n.toLowerCase())) || (pinOf(s) && /[A-Za-z]{4}/.test(s))) || ''
  }
  text = text.replace(/\S+@\S+|\+?\d[\d\s-]{9,}\d/g, ' ')
  if (!text.trim()) return out
  const pin = pinOf(text)
  if (pin) out.pin = pin
  const state = STATES.find((n) => text.toLowerCase().replace(/tamilnadu/g, 'tamil nadu').includes(n.toLowerCase()))
  if (state) out.state = state
  const parts = text.replace(/[1-9]\d{2}\s?\d{3}(?!\s?\d)/, '').replace(/\b(pin\s*code|pin|india)\b\s*[:\-–]?/gi, '').split(/[,;\t]|\s[-–]\s|\.\s/)
    .map(tidy).filter((s) => s && !STATES.some((n) => n.toLowerCase().replace(/ /g, '') === s.toLowerCase().replace(/ /g, '')))
    .map((s) => (state ? tidy(s.replace(new RegExp(state.replace(' ', '\\s?'), 'i'), '')) : s)).filter(Boolean)
  const last = (parts.pop() || '').replace(/\b(dt|dist|district)\b\.?/gi, '')
  if (/^[\p{L} .()]{3,40}$/u.test(last)) { out.currentCity = titleCase(tidy(last)); out.town = out.currentCity }
  else if (last) parts.push(last)
  if (found && parts.length) {
    if (parts.length > 1 && /^[\p{L} .()]{3,60}$/u.test(parts.at(-1))) out.area = titleCase(parts.pop())
    out.street = parts.join(', ').slice(0, 200)
  }
  return out
}

function education(lines) {
  const records = []
  let r = null
  const start = () => { r = { institution: '', qualification: '', specialization: '', fromYear: '', toYear: '', score: '', scoreType: 'Percentage', level: '' }; records.push(r) }
  for (const raw of lines) {
    const line = bullet(raw)
    if (!line.trim()) continue
    const cells = line.split(/\t|\s\|\s/).map(tidy).filter(Boolean)
    const hit = DEGREES.map(([re, level, school]) => ({ m: re.exec(line), level, school })).filter((d) => d.m).sort((a, b) => a.m.index - b.m.index)[0]
    const place = cells.flatMap((c) => c.split(/,\s*|\s[-–]\s/)).map(tidy).find((c) => SCHOOL.test(c) && !/^(name of (the )?)?(college|university|institut(e|ion)|school|board|\/|\s|and|or|name)+$/i.test(c) && !/^(higher )?secondary school( leaving)?( certificate)?$/i.test(c))
    const years = [...line.matchAll(/\b(19[5-9]\d|20[0-4]\d)\b/g)].map((m) => m[1])
    const short = years.length === 1 && /\b(20\d\d)\s*[-–]\s*(\d\d)\b(?!\d)/.exec(line)
    if (short) years.push(short[1].slice(0, 2) + short[2])
    const score = /(?:c\.?g\.?p\.?a|g\.?p\.?a)\D{0,12}(\d{1,2}(?:\.\d+)?)/i.exec(line) || /\b(\d{1,2}(?:\.\d+)?)\s*(?:\/\s*10(?:\.0)?\b|c\.?g\.?p\.?a)/i.exec(line)
    const percent = /\b(\d{2,3}(?:\.\d+)?)\s*(?:%|percent)/i.exec(line) || /percentage\D{0,5}(\d{2,3}(?:\.\d+)?)/i.exec(line)

    const newRecord = !r || (hit && r.qualification) || (place && r.institution && (r.qualification || !hit)) || (years.length && r.toYear && (hit || place))
    if (newRecord) { if (!hit && !place) continue; start() }
    if (hit && !r.qualification) {
      r.level = hit.level
      r.qualification = hit.school ? (hit.level === '12th / HSC' ? 'HSC' : 'SSLC') : tidy(hit.m[0].replace(/\s+/g, ' ')).slice(0, 80)
      if (/^[A-Z]\.?\s?[A-Z]$/.test(r.qualification)) r.qualification += r.qualification.includes('.') ? '.' : ''
      if (!hit.school) {
        const after = line.slice(hit.m.index + hit.m[0].length)
        const branch = tidy(after.replace(/^[\s.,:([–-]*(in\b|of\b)?/i, '').split(/[,)\]\t|;:]|\s[-–]\s|\b(?:19|20)\d\d\b|\bfrom\b|\bat\b|\bwith\b/)[0])
        if (/^[A-Za-z&.()/ ]{2,70}$/.test(branch) && !SCHOOL.test(branch) && !/^(c?gpa|percentage|pursuing)$/i.test(branch)) r.specialization = branch
      }
    }
    if (place && !r.institution) r.institution = place.slice(0, 160)
    if (years.length && !r.toYear) {
      const ongoing = /\b(present|pursuing|till date|current|ongoing)\b/i.test(line)
      if (years.length > 1) { r.fromYear = years[0]; r.toYear = years[1] } else if (ongoing) r.fromYear = years[0]
      else r.toYear = years[0]
      if (ongoing) r.ongoing = true
    }
    if (!r.score && score && +score[1] > 0 && +score[1] <= 10) { r.score = String(Math.round(score[1] * 100) / 100); r.scoreType = 'CGPA' }
    else if (!r.score && percent && +percent[1] <= 100) r.score = String(Math.round(percent[1] * 100) / 100)
  }
  return records.filter((x) => x.qualification || (x.institution && (x.toYear || x.score)))
    .sort((a, b) => (b.toYear || (b.ongoing ? '9999' : '0')).localeCompare(a.toYear || (a.ongoing ? '9999' : '0'))).slice(0, 10)
}

// A job starts on a line with years. The words before them are the job title and company, in either order.
const ROLE = /\b(engineer|developer|manager|supervisor|technician|operator|analyst|executive|assistant|officer|designer|intern|trainee|consultant|lead|head|accountant|administrator|foreman|surveyor|draughtsman|draftsman|programmer|tester|specialist|associate|director)\b/i
function jobs(lines) {
  const out = []
  let before = []
  for (const raw of lines) {
    const line = bullet(raw)
    const years = [...line.matchAll(/\b(19[5-9]\d|20[0-4]\d)\b/g)].map((m) => m[1])
    const current = /\b(present|till date|current|ongoing|now)\b/i.test(line)
    if (years.length > 1 || (years.length && current)) {
      const words = [...before, line.replace(/\(?\b(?:[A-Za-z]{3,9}\.?\s*)?(?:19|20)\d\d\b.*$/, '')].join(', ').split(/,\s*|\t|\||\s[-–—]\s|\bat\b/).map(tidy).filter((w) => w && w.length < 80)
      const role = words.find((w) => ROLE.test(w)) || ''
      const company = words.find((w) => w !== role) || ''
      if (role || company) { out.push({ company, role, fromYear: years[0], toYear: current ? '' : years[1], current, work: '' }); before = []; continue }
    }
    if (out.length && (raw !== line || line.length > 45)) { const j = out.at(-1); j.work = tidy(`${j.work} ${line}`).slice(0, 500); before = [] }
    else { before.push(line); if (before.length > 2) before.shift() }
  }
  return out.slice(0, 10)
}

export function parseResume(text, title = '') {
  title = tidy(title)
  const lines = text.replace(/\r/g, '').replace(/[\u00a0\u2002-\u200a]/g, ' ').split('\n').map((l) => l.replace(/ +/g, ' ').trimEnd())
  const filled = lines.filter((l) => l.trim())
  const s = sections(filled, title)
  const all = filled.join('\n')
  const out = { ...name(filled, title), ...address(filled) }

  const email = /[A-Z0-9._%+-]+@[A-Z0-9-]+(?:\.[A-Z0-9-]+)*\.[A-Z]{2,}/i.exec(all)
  if (email) out.email = email[0].toLowerCase()
  const mobile = /(?:^|[^\d])(?:\+?\s?91[\s-]*|0)?([6-9]\d{4}[\s-]?\d{5}|[6-9]\d{2}[\s-]\d{3}[\s-]\d{4})(?!\d)/m.exec(all)
  if (mobile) out.mobile = mobile[1].replace(/\D/g, '')

  const dob = label(filled, /^.*?\b(date of birth|birth date|d\.?\s?o\.?\s?b\b\.?)\s*[:\-–]*/i)
  if (dob && date(dob.value)) out.dob = date(dob.value)
  const gender = /\b(?:gender|sex)\s*[:\-–]*\s*(male|female)\b/i.exec(all)
  if (gender) out.gender = titleCase(gender[1].toUpperCase())
  const father = label(filled, /^father'?’?s?\s*name\s*[:\-–]*/i)
  const fatherName = father && tidy(father.value.replace(/^(mr|shri|thiru)\b\.?\s*/i, ''))
  if (fatherName && /^[\p{L}\p{M}.'’ -]{2,60}$/u.test(fatherName)) out.fatherName = titleCase(fatherName)

  const intro = tidy(s.intro.map(bullet).join(' '))
  if (intro.length >= 30) out.introduction = shorten(intro, MAX_ABOUT)
  const skills = [...new Set(s.skills.flatMap((l) => bullet(l).replace(/^[A-Za-z &/]{3,30}:\s*/, '').split(/[,;|•●▪\t]/)).map(tidy).filter((x) => x && x.length <= 60))]
  if (skills.length) out.skills = skills.reduce((a, x) => (a.length + x.length + 2 <= MAX_ABOUT && countSkills(a) < MAX_SKILLS ? (a ? `${a}, ${x}` : x) : a), '')

  const years = /\b(\d{1,2}(?:\.\d)?)\s*\+?\s*(?:years?|yrs?)\b[^.\n]{0,25}\bexperience\b/i.exec(all)
  const work = s.experience.map(bullet).filter(Boolean)
  const intern = work.length && /\bintern(ship)?\b/i.test(work.join(' '))
  if (years && +years[1] > 0) { out.candidateType = 'Experienced'; out.experienceYears = years[1] }
  else if (work.length && !intern && !/\b(fresher|nil|no experience)\b/i.test(work.join(' '))) out.candidateType = 'Experienced'
  else if (/\bfresher\b/i.test(all)) out.candidateType = 'Fresher'
  if (out.candidateType === 'Experienced') out.experience = jobs(s.experience)

  const records = education(s.education)
  if (records.length) {
    const best = RANK.find((l) => records.some((r) => r.level === l))
    if (best) out.highestQualification = best
    const now = new Date().getFullYear()
    const end = records[0].toYear
    if (records[0].ongoing || +end > now) {
      out.isStudent = 'Yes'
      if (+end >= now && +end <= now + 6) out.gradYear = end
    }
    out.education = records.map(({ level, ongoing, ...r }) => r)
  }
  return Object.fromEntries(Object.entries(out).filter(([, v]) => v && v.length))
}
