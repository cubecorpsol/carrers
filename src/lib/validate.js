import { GENDERS, CANDIDATE_TYPES, MAX_PURPOSE, MAX_SKILLS, MAX_ABOUT, countSkills, YES_NO, STATES, JOIN_BY, QUALIFICATIONS, NEEDS_DEGREE, DEPARTMENTS, MIN_AGE, MAX_FILE_BYTES } from '../config.js'

const NAME = /^(?=.*\p{L})[\p{L}\p{M} .'’-]+$/u
const REQUIRED = 'This field is required.'
const CHOOSE = 'Choose an option.'

export const cleanMobile = (v) => v.replace(/[\s-]/g, '').replace(/^(\+91|0)(?=\d{10}$)/, '')

function age(iso) {
  const [y, m, d] = iso.split('-').map(Number)
  if (!y || !m || !d) return null
  const t = new Date()
  const n = t.getFullYear() - y - (t.getMonth() + 1 < m || (t.getMonth() + 1 === m && t.getDate() < d) ? 1 : 0)
  return n < 0 ? null : n
}

export function checkFile(file) {
  if (!file) return 'Upload your resume.'
  if (!/\.(pdf|docx?)$/i.test(file.name)) return 'Upload a PDF, DOC or DOCX file.'
  if (file.size > MAX_FILE_BYTES) return 'The file must be 5 MB or smaller.'
  if (file.size < 1024) return 'The file looks empty. Choose another file.'
  return ''
}

export function validate(f, file) {
  const e = {}
  const need = (...names) => names.forEach((n) => { if (!String(f[n]).trim()) e[n] = REQUIRED })
  const pick = (name, list) => { if (!list.includes(f[name])) e[name] = CHOOSE }

  const fileError = checkFile(file)
  if (fileError) e.resume = fileError

  need('firstName', 'lastName', 'fatherName', 'dob', 'mobile', 'email', 'currentCity', 'street', 'area', 'town', 'pin')
  for (const n of ['firstName', 'lastName', 'fatherName']) if (!e[n] && !NAME.test(f[n].trim())) e[n] = 'Use letters only.'
  for (const n of ['currentCity', 'area', 'town']) if (!e[n] && !/\p{L}{2}/u.test(f[n])) e[n] = 'Enter a place name.'
  if (!e.dob) {
    const a = age(f.dob)
    if (a === null || a > 100) e.dob = 'Enter a valid date of birth.'
    else if (a < MIN_AGE) e.dob = `You must be at least ${MIN_AGE} years old.`
  }
  const mobile = cleanMobile(f.mobile)
  if (!e.mobile && (!/^[6-9]\d{9}$/.test(mobile) || /^(\d)\1{9}$/.test(mobile))) e.mobile = 'Enter a 10-digit Indian mobile number.'
  if (!e.email && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(f.email.trim())) e.email = 'Enter a valid email address.'
  if (!e.pin && !/^[1-9]\d{5}$/.test(f.pin.trim())) e.pin = 'Enter a 6-digit PIN code.'
  pick('gender', GENDERS)
  pick('state', STATES)
  pick('relocate', YES_NO)

  need('introduction', 'skills', 'purpose')
  if (!e.purpose && f.purpose.trim().length > MAX_PURPOSE) e.purpose = `Use ${MAX_PURPOSE} characters or fewer.`
  for (const n of ['introduction', 'skills']) if (!e[n] && f[n].trim().length > MAX_ABOUT) e[n] = `Use ${MAX_ABOUT} characters or fewer.`
  if (!e.skills && countSkills(f.skills) > MAX_SKILLS) e.skills = `Enter up to ${MAX_SKILLS} skills.`
  if (!e.introduction && f.introduction.trim().length < 30) e.introduction = 'Write at least 30 characters.'
  pick('candidateType', CANDIDATE_TYPES)
  const birthYear = e.dob ? 0 : +f.dob.slice(0, 4)
  if (f.candidateType === 'Experienced') {
    need('experienceYears')
    if (!e.experienceYears && !(/^\d{1,2}(\.\d)?$/.test(f.experienceYears.trim()) && +f.experienceYears > 0 && +f.experienceYears <= 60)) e.experienceYears = 'Enter years as a number, such as 2 or 2.5.'
    if (!e.experienceYears && birthYear && +f.experienceYears > age(f.dob) - 14) e.experienceYears = 'This does not match your date of birth.'
    const thisYear = new Date().getFullYear()
    f.experience.forEach((r, i) => {
      const k = (n) => `experience.${i}.${n}`
      for (const n of ['company', 'role', 'fromYear', ...(r.current ? [] : ['toYear'])]) {
        if (!r[n].trim()) e[k(n)] = REQUIRED
        else if (/Year$/.test(n) && !(/^\d{4}$/.test(r[n]) && +r[n] >= 1950 && +r[n] <= thisYear)) e[k(n)] = 'Enter a valid year.'
      }
      if (!r.current && !e[k('fromYear')] && !e[k('toYear')] && +r.toYear < +r.fromYear) e[k('toYear')] = 'Must be the same as or after From year.'
    })
  }

  pick('highestQualification', QUALIFICATIONS)
  pick('isStudent', YES_NO)
  if (f.isStudent === 'Yes' && !f.gradYear) e.gradYear = 'Choose a year.'
  const seen = new Set()
  const maxYear = new Date().getFullYear() + 6
  f.education.forEach((r, i) => {
    const k = (n) => `education.${i}.${n}`
    const names = ['institution', 'qualification', 'fromYear', 'toYear', 'score']
    if (i === 0 && NEEDS_DEGREE.includes(f.highestQualification)) names.push('specialization')
    for (const n of names) if (!r[n].trim()) e[k(n)] = REQUIRED
    for (const y of ['fromYear', 'toYear']) {
      if (!e[k(y)] && !(/^\d{4}$/.test(r[y]) && +r[y] >= 1950 && +r[y] <= maxYear)) e[k(y)] = 'Enter a valid year.'
    }
    if (!e[k('fromYear')] && !e[k('toYear')] && +r.toYear < +r.fromYear) e[k('toYear')] = 'Must be the same as or after From year.'
    if (!e[k('fromYear')] && birthYear && +r.fromYear < birthYear + 3) e[k('fromYear')] = 'This does not match your date of birth.'
    const same = [r.institution, r.qualification, r.fromYear].map((v) => v.trim()).join('|').toLowerCase()
    if (r.institution.trim() && seen.has(same)) e[k('institution')] = 'You have already added this record.'
    seen.add(same)
    const max = r.scoreType === 'CGPA' ? 10 : 100
    if (!e[k('score')] && !(/^\d{1,3}(\.\d{1,2})?$/.test(r.score.trim()) && +r.score > 0 && +r.score <= max)) e[k('score')] = `Enter a number up to ${max}.`
  })

  pick('department', DEPARTMENTS)
  if (f.department === 'Other Departments') need('otherDepartment')
  pick('siteWork', YES_NO)
  pick('joinBy', JOIN_BY)
  if (!f.consent) e.consent = 'Tick the box to continue.'
  return e
}
