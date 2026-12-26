// Compares the typed address with the address Google found for the GPS position.
// Different spellings of the same place count as the same: Trichy and Tiruchirappalli, Erode and Erodu, Periyarnagar and Periyar Nagar.
const OTHER_NAMES = [
  ['tiruchirappalli', 'trichy', 'tiruchi', 'trichinopoly'], ['coimbatore', 'kovai'], ['chennai', 'madras'], ['thanjavur', 'tanjore'], ['thoothukudi', 'tuticorin'],
  ['udhagamandalam', 'ooty', 'ootacamund', 'udagai'], ['tirunelveli', 'nellai'], ['kanyakumari', 'cape comorin'], ['kanchipuram', 'conjeevaram'], ['tiruppur', 'tirupur'],
  ['puducherry', 'pondicherry', 'pondy'], ['bengaluru', 'bangalore'], ['mysuru', 'mysore'], ['mangaluru', 'mangalore'], ['kochi', 'cochin', 'ernakulam'], ['kozhikode', 'calicut'],
  ['thiruvananthapuram', 'trivandrum'], ['thrissur', 'trichur'], ['palakkad', 'palghat'], ['kollam', 'quilon'], ['alappuzha', 'alleppey'], ['mumbai', 'bombay'], ['kolkata', 'calcutta'],
  ['visakhapatnam', 'vizag'], ['vijayawada', 'bezawada'], ['gurugram', 'gurgaon'], ['delhi', 'new delhi'], ['vadodara', 'baroda'], ['prayagraj', 'allahabad'],
]
const EXTRA = /\b(town|city|dist|district|dt|taluk|taluka|tk|post|po|village|urban|rural|corporation|municipality)\b/g

const plain = (v) => String(v || '').normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim()
const words = (v) => (plain(v).replace(EXTRA, ' ').trim() || plain(v)).split(/\s+/).filter(Boolean)
// Letters that are often swapped when Indian names are written in English
const sound = (v) => v.replace(/zh/g, 'l').replace(/([bcdgkpst])h/g, '$1').replace(/ee|ea/g, 'i').replace(/oo|ou/g, 'u').replace(/w/g, 'v').replace(/ck|q/g, 'k').replace(/(.)\1+/g, '$1')

function distance(a, b) {
  let row = Array.from({ length: b.length + 1 }, (_, i) => i)
  for (let i = 1; i <= a.length; i++) {
    const next = [i]
    for (let j = 1; j <= b.length; j++) next[j] = Math.min(row[j] + 1, next[j - 1] + 1, row[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1))
    row = next
  }
  return row[b.length]
}
function alike(a, b) {
  const x = sound(a), y = sound(b)
  const size = Math.min(x.length, y.length)
  // A different first letter is nearly always a different place, such as Salem and Palem.
  return x === y || (x[0] === y[0] && distance(x, y) <= (size < 5 ? 0 : size < 8 ? 1 : 2))
}
const known = (joined) => OTHER_NAMES.findIndex((g) => g.some((n) => n.replace(/ /g, '') === joined))

export function samePlace(a, b) {
  const x = words(a), y = words(b)
  if (!x.length || !y.length) return false
  const p = x.join(''), q = y.join('')
  const group = known(p)
  if (group >= 0 && known(q) >= 0) return group === known(q)
  if (alike(p, q)) return true
  const [few, many] = x.length <= y.length ? [x, y] : [y, x]
  // "Periyar Nagar" is inside "Periyar Nagar East", but "Nagar" alone says nothing.
  return few.join('').length >= 5 && few.join('') !== 'nagar' && few.every((w) => many.some((m) => alike(w, m)))
}

// status: same, different, look (the area differs: worth a look, but local names vary), empty (not typed yet) or unknown (nothing to compare with)
export function compareAddress(form, place) {
  const { address, accuracy } = place
  const names = [...new Set([address.currentCity, address.town, address.area, ...(place.names || [])].filter(Boolean))]
  const name = (key, label, found, options, soft) => ({
    key, label, typed: form[key], found, soft,
    status: !form[key].trim() ? 'empty' : !options.length ? 'unknown' : options.some((n) => samePlace(form[key], n)) ? 'same' : soft ? 'look' : 'different',
  })
  const pin = form.pin.trim()
  // When the position is rough, a neighbouring PIN code (same first three digits) is not a mistake.
  const pinSame = pin === address.pin || (accuracy > 500 && /^\d{6}$/.test(pin) && pin.slice(0, 3) === address.pin.slice(0, 3))
  const rows = [
    name('currentCity', 'City', address.currentCity || address.town, names),
    name('area', 'Area', address.area, address.area ? [...names, address.street, place.text].filter(Boolean) : [], true),
    name('town', 'Town', address.town || address.currentCity, names),
    { key: 'state', label: 'State', typed: form.state, found: address.state, status: !address.state ? 'unknown' : form.state === address.state ? 'same' : 'different' },
    { key: 'pin', label: 'PIN code', typed: form.pin, found: address.pin, status: !pin ? 'empty' : !address.pin ? 'unknown' : pinSame ? 'same' : 'different' },
  ]
  const has = (s) => rows.some((r) => r.status === s)
  const sure = rows.some((r) => r.status === 'same' && r.key !== 'state')
  return { rows, result: has('different') ? 'different' : has('empty') ? 'incomplete' : sure ? 'same' : 'unknown' }
}

// Suburbs use the name of the big city nearby, such as Chennai for a PIN code in Chengalpattu district.
export function fitsPin(value, pin, list) {
  const [, , ...names] = list[pin]
  const near = new Set(Object.entries(list).filter(([p]) => p.slice(0, 3) === pin.slice(0, 3)).map(([, v]) => v[2]))
  return [...names, ...near].some((n) => samePlace(value, n))
}

// The state, city, town and area for a PIN code. What the candidate typed is kept when it fits; auto holds what an earlier PIN code filled in.
export function addressFromPin(form, pin, list, auto = {}) {
  const [state, town, district, ...rest] = list[pin]
  const old = (n) => !form[n].trim() || form[n] === auto[n]
  const areaFits = !old('area') && fitsPin(form.area, pin, list)
  const out = {}
  if (state) out.state = state
  if (old('currentCity') || !fitsPin(form.currentCity, pin, list)) out.currentCity = district
  if (old('town') || (!areaFits && !fitsPin(form.town, pin, list))) out.town = town
  // An area typed by hand may be a small village that is not listed.
  if (form.area && form.area === auto.area && ![town, district, ...rest].includes(form.area)) out.area = ''
  return out
}

// Compares the typed address with the India Post names for its PIN code. list: { pin: [state, main town, district, ...places] }
export function checkPin(form, list) {
  const pin = form.pin.trim()
  const entry = list[pin]
  if (!entry) return { ok: false, errors: { pin: 'This PIN code is not in the India Post list. Check the number.' } }
  const [state, , ...names] = entry
  const errors = {}
  if (state && form.state && form.state !== state) errors.state = `PIN code ${pin} is in ${state}.`
  const fits = (v) => fitsPin(v, pin, list)
  const examples = [...new Set(names.slice(0, 4))].join(', ')
  if (form.currentCity.trim() && !fits(form.currentCity)) errors.currentCity = `This does not match PIN code ${pin}. Use your city or district, such as ${names[0]}.`
  // Small villages and streets may not be listed, so one of the two is enough.
  if (form.town.trim() && form.area.trim() && !fits(form.town) && !fits(form.area)) errors.town = `Neither this town nor your area matches PIN code ${pin}, which covers ${examples}.`
  const full = ['currentCity', 'area', 'town', 'state'].every((n) => form[n].trim())
  return { ok: full && !Object.keys(errors).length, errors }
}

// positions: [pin, latitude, longitude, pin, ...] in thousandths of a degree
export function closestPins(positions, lat, lng) {
  const out = []
  const shrink = Math.cos((lat * Math.PI) / 180)
  for (let i = 0; i < positions.length; i += 3) out.push({ pin: String(positions[i]), km: Math.hypot(positions[i + 1] / 1000 - lat, (positions[i + 2] / 1000 - lng) * shrink) * 111.2 })
  return out.sort((a, b) => a.km - b.km)
}

// Without Google the position is compared by distance. A PIN code area can be wide in villages, and post office positions are approximate.
const NEAR_KM = 25
export function compareDistance(form, near) {
  const pin = form.pin.trim()
  if (!/^\d{6}$/.test(pin)) return { rows: [], result: 'incomplete' }
  const km = near.km[pin]
  return { rows: [], km, result: km === undefined ? 'unknown' : km <= NEAR_KM ? 'same' : 'different' }
}

// "Trichy" also finds Tiruchirappalli
export function otherNames(text) {
  const q = plain(text)
  if (!q) return []
  return [...new Set([q, ...(q.length < 4 ? [] : OTHER_NAMES.filter((g) => g.some((n) => n.startsWith(q))).flat())])]
}
// lists: { d: ['Erode, Tamil Nadu', ...], n: [name, pin, index in d, 1 for a town and 0 for a village, ...] }
export function matchPlaces(names, lists, max = 8) {
  const wanted = names.map((n) => [n, sound(n.replace(/ /g, ''))])
  const out = []
  for (const { d, n } of lists) for (let i = 0; i < n.length; i += 4) {
    const name = plain(n[i])
    const heard = sound(name.replace(/ /g, ''))
    let score = 9
    for (const [q, s] of wanted) {
      if (name === q) score = 0
      else if (name.startsWith(q)) score = Math.min(score, 1)
      else if (heard.startsWith(s)) score = Math.min(score, 2)
      else if (s.length >= 5 && distance(s, heard.slice(0, s.length)) <= 1) score = Math.min(score, 3)
    }
    if (score < 9) out.push({ name: n[i], pin: String(n[i + 1]), where: d[n[i + 2]], rank: score * 4 + (d[n[i + 2]].endsWith('Tamil Nadu') ? 0 : 2) + (n[i + 3] ? 0 : 1) })
  }
  return out.sort((a, b) => a.rank - b.rank || a.name.length - b.name.length || a.name.localeCompare(b.name)).slice(0, max)
}
