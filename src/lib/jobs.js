import { useEffect, useState } from 'react'
import { API_URL } from '../config.js'
import { FIRST_OPENING } from '../content.js'

// state: 'loading', 'ready' or 'error'
export function useJobs() {
  const [data, setData] = useState(API_URL ? { state: 'loading', jobs: [] } : { state: 'ready', jobs: [FIRST_OPENING] })
  useEffect(() => {
    if (!API_URL) return
    fetch(API_URL).then((r) => r.json())
      .then((out) => setData(out.ok ? { state: 'ready', jobs: out.jobs } : { state: 'error', jobs: [] }))
      .catch(() => setData({ state: 'error', jobs: [] }))
  }, [])
  return data
}

export function niceDate(iso) {
  const [y, m, d] = iso.split('-').map(Number)
  return y && m && d ? new Date(y, m - 1, d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : iso
}
