const MAX_ERROR = 3000 // metres. Computers without GPS often guess from the internet connection and can be hundreds of kilometres out.
const BEST = 25 // stop at once
const GOOD = 100 // stop after a few seconds
export const EXACT = 300 // good enough for a street address
export const NOT_ACCURATE = 'rough'

// The first position is often rough and improves within seconds, on phones and on laptops with Wi-Fi, so this keeps the best one.
export function locate() {
  if (!window.isSecureContext || !navigator.geolocation) return Promise.resolve({ error: 'insecure' })
  return new Promise((resolve) => {
    let best = null
    let ended = false
    const end = (error) => {
      if (ended) return
      ended = true
      navigator.geolocation.clearWatch(id)
      timers.forEach(clearTimeout)
      if (best && best.accuracy <= MAX_ERROR) resolve(best)
      else resolve(best && !error ? { error: NOT_ACCURATE, accuracy: best.accuracy } : { error: error || 'failed' })
    }
    const got = ({ coords: c }) => {
      if (!best || c.accuracy < best.accuracy) best = { lat: c.latitude, lng: c.longitude, accuracy: c.accuracy }
      if (best.accuracy <= BEST) setTimeout(() => end(), 0)
    }
    const id = navigator.geolocation.watchPosition(got, (e) => { if (e.code === 1) setTimeout(() => end('denied'), 0) }, { enableHighAccuracy: true, maximumAge: 0 })
    // Some computers answer only when high accuracy is not asked for.
    navigator.geolocation.getCurrentPosition(got, () => {}, { maximumAge: 0, timeout: 12000 })
    const timers = [
      setTimeout(() => best && best.accuracy <= GOOD && end(), 5000),
      // A computer without GPS: waiting longer does not help. A phone may still improve.
      setTimeout(() => best && best.accuracy > MAX_ERROR && end(), window.matchMedia('(pointer: fine)').matches ? 4000 : 8000),
      setTimeout(() => best && end(), 12000), // a phone can need this long to find GPS satellites
      // Long enough to answer the browser's permission question
      setTimeout(() => end(), 25000),
    ]
  })
}
