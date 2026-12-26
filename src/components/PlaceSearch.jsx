import { useEffect, useState } from 'react'
import { searchPlaces } from '../lib/places.js'

// Used when the device cannot find its own position.
export default function PlaceSearch({ onPlace, onPin }) {
  const [text, setText] = useState('')
  const [list, setList] = useState(null)
  const q = text.trim()

  useEffect(() => {
    let current = true
    if (q.length < 2 || /^\d/.test(q)) { setList(null); return }
    const timer = setTimeout(() => searchPlaces(q).then((r) => current && setList(r)).catch(() => current && setList([])), 120)
    return () => { current = false; clearTimeout(timer) }
  }, [q])

  const change = (v) => {
    setText(v)
    if (/^[1-9]\d{5}$/.test(v.trim())) onPin(v.trim())
  }
  const move = (e, step) => {
    const all = [...e.currentTarget.querySelectorAll('input, li button')]
    const next = all[all.indexOf(document.activeElement) + step]
    if (next) { e.preventDefault(); next.focus() }
  }
  const keys = (e) => {
    if (e.key === 'ArrowDown') move(e, 1)
    else if (e.key === 'ArrowUp') move(e, -1)
    else if (e.key === 'Enter') {
      e.stopPropagation() // Enter chooses a place here, instead of moving to the next box
      if (e.target.matches('input')) { e.preventDefault(); if (list?.[0]) onPlace(list[0]) }
    }
  }
  return (
    <div className="notice search" onKeyDown={keys}>
      <div className="box">
        <label htmlFor="place-search">Town, village or PIN code</label>
        <input id="place-search" data-skip type="text" autoComplete="off" placeholder="Such as Chennimalai" value={text} onChange={(e) => change(e.target.value)} />
      </div>
      {list && <ul>{list.map((p) => <li key={p.name + p.pin}><button type="button" onClick={() => onPlace(p)}><strong>{p.name}</strong><span>{p.where} {p.pin}</span></button></li>)}</ul>}
      <p className="hint" role="status">{list && (list.length ? 'Choose your place and we will fill in your address.' : 'No place found. Check the spelling, or type your PIN code.')}</p>
    </div>
  )
}
