import { useState } from 'react'
import PlaceSearch from './PlaceSearch.jsx'
import { findAddress } from '../lib/api.js'
import { nearbyPins } from '../lib/pins.js'
import { EXACT, locate } from '../lib/locate.js'

const MARK = { same: 'Same', different: 'Different', empty: 'Not filled', look: 'Check this', unknown: 'Not checked' }
/*
 * Works in three ways, so the button is useful on every device:
 * 1. GPS or Wi-Fi position + Google: the full address.
 * 2. Position without Google: the closest PIN codes to choose from.
 * 3. No usable position, as on many computers: the candidate searches for the town, village or PIN code.
 * place and check live in the form, so the result follows every edit.
 */
export default function GetLocation({ place, check, missing, pin, askPin, away, error, onStart, onFound, onNoPosition, onReplace, onPin, onPlace, onAway }) {
  const [busy, setBusy] = useState('')

  const [note, setNote] = useState('')
  const say = (text) => { setNote(text); setTimeout(() => setNote(''), 4000) }

  async function find() {
    setNote('')
    const filled = onStart() // a typed PIN code updates the places at once, before the position is known
    setBusy('Finding your location')
    const pos = await locate()
    if (pos.error) {
      setBusy('')
      if (filled) say('Address updated')
      return onNoPosition()
    }
    setBusy('Checking your address')
    const at = { lat: pos.lat, lng: pos.lng, accuracy: Math.round(pos.accuracy) }
    // A rough position would give somebody else's street.
    const out = pos.accuracy <= EXACT ? await findAddress(pos.lat, pos.lng) : { ok: false }
    let known = true
    if (out.ok) onFound({ ...at, address: out.address, names: out.names || [], text: out.text })
    else {
      const near = await nearbyPins(pos.lat, pos.lng)
      if (near) onFound({ ...at, near })
      else { known = Boolean(filled); onNoPosition() }
    }
    setBusy('')
    if (known) say('Location updated')
  }

  const result = check?.result
  const distance = place && (place.accuracy > 1000 ? `${(place.accuracy / 1000).toFixed(1)} km` : `${place.accuracy} m`)
  return (
    <>
      <div className="locate">
        <button type="button" className="button" onClick={find} disabled={Boolean(busy)}>
          <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M12 2a7 7 0 0 0-7 7c0 5 7 13 7 13s7-8 7-13a7 7 0 0 0-7-7zm0 9.500a2.500 2.500 0 1 1 0-5 2.500 2.500 0 0 1 0 5z" fill="currentColor" /></svg>
          {busy || note || (place ? 'Get location again' : 'Get location')}
        </button>
        <p className="hint">Fills in your address and checks it. Works on phones and computers.</p>
      </div>
      {askPin && <div className="wide"><PlaceSearch onPlace={onPlace} onPin={onPin} /></div>}
      <div className="wide" role="status" hidden={!place}>
        {!busy && place && check && (
          <div className={`match ${result}`}>
            <strong>{place.auto && place.auto === pin ? 'We filled in the closest PIN code. Please check it.' : { same: 'Your address matches your location', different: 'Your address does not match your location', incomplete: place.near ? 'We found your location' : 'Fill in the empty boxes to finish the check', unknown: 'We could not compare this address' }[result]}</strong>
            {place.near ? <>
              {check.km !== undefined && <p>PIN code {pin} is about {check.km < 1 ? 'less than 1' : Math.round(check.km)} km from where you are.</p>}
              <div className="box pick">
                <label htmlFor="pick-pin">{result === 'incomplete' ? 'Choose your PIN code' : 'PIN codes near you'}</label>
                <select id="pick-pin" data-skip value={place.near.some((n) => n.pin === pin) ? pin : ''} onChange={(e) => e.target.value && onPin(e.target.value)}>
                  <option value="">Select</option>
                  {place.near.map((n) => <option key={n.pin} value={n.pin}>{n.pin}, {n.name}</option>)}
                </select>
              </div>
            </> : <>
              <p>Location found: {place.text}</p>
              {missing.length > 0 && <p><strong>Google does not know the {missing.join(' or ')} here.</strong> Please type it.</p>}
              <table>
                <thead><tr><th scope="col">Detail</th><th scope="col">You typed</th><th scope="col">Location</th><th scope="col">Result</th></tr></thead>
                <tbody>{check.rows.map((r) => <tr key={r.key} className={r.status}><th scope="row">{r.label}</th><td>{r.typed || '-'}</td><td>{r.found || '-'}</td><td>{MARK[r.status]}</td></tr>)}</tbody>
              </table>
            </>}
            <p className="hint">Accurate to about {distance}. {place.accuracy > EXACT && 'For your exact address, turn on GPS and Precise location for this browser, then press Get location again. '}{!place.near && 'Small spelling differences are accepted. The street is not checked, because GPS can be off by a few houses. '}<a href={`https://www.google.com/maps/search/?api=1&query=${place.lat},${place.lng}`} target="_blank" rel="noreferrer">See it on a map</a></p>
            {result === 'different' && <>
              <p>{place.near ? 'Choose your PIN code from the list, correct your address above, or tick this box:' : 'Correct your address above, or choose one of these:'}</p>
              {!place.near && <button type="button" className="button plain" onClick={onReplace}>Use the location address</button>}
              <label className="check"><input id="locationAway" type="checkbox" checked={away} aria-invalid={error ? true : undefined} aria-describedby={error ? 'location-error' : undefined} onChange={(e) => onAway(e.target.checked)} />My typed address is correct. I am not there right now.</label>
              {error && <p className="error" id="location-error">{error}</p>}
            </>}
          </div>
        )}
      </div>
    </>
  )
}
