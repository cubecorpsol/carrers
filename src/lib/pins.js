import { checkPin, closestPins } from './matchPlace.js'

// One small file per first two digits, loaded only when a PIN code is typed. Nothing is sent anywhere.
const files = import.meta.glob('../data/pins/*.json', { import: 'default' })

// Returns the PIN codes of that region. When the file cannot be loaded the check is skipped, so nobody is blocked by a bad connection.
export async function lookUpPin(pin) {
  if (!/^[1-9]\d{5}$/.test(pin)) return null
  const load = files[`../data/pins/${pin.slice(0, 2)}.json`]
  try { return { pin, list: load ? await load() : {} } } catch { return null }
}
export const pinResult = (form, data) => (data && data.pin === form.pin.trim() ? checkPin(form, data.list) : null)

// The closest PIN codes to a position, with a name for each. Also gives the distance to any PIN code.
export async function nearbyPins(lat, lng) {
  try {
    const { default: positions } = await import('../data/positions.json')
    const all = closestPins(positions, lat, lng)
    if (all[0].km > 60) return null // outside India
    const near = await Promise.all(all.slice(0, 8).map(async ({ pin, km }) => {
      const [, town, ...names] = (await lookUpPin(pin))?.list[pin] || []
      return { pin, km, name: [...new Set([town || names[1], names[0]])].filter(Boolean).join(', ') }
    }))
    return Object.assign(near, { km: Object.fromEntries(all.map((p) => [p.pin, p.km])) })
  } catch { return null }
}
