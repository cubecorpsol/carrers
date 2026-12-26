import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { samePlace, compareAddress, compareDistance, closestPins, addressFromPin, matchPlaces, otherNames, checkPin } from '../src/lib/matchPlace.js'
import { loadBackend } from './gas-mock.mjs'

test('spelling variations of one place are the same', () => {
  for (const [a, b] of [['Erode', 'erodu'], ['ERODE', 'Erode District'], ['Trichy', 'Tiruchirappalli'], ['Kovai', 'Coimbatore'], ['Bangalore', 'Bengaluru'], ['Tirupur', 'Tiruppur'], ['Periyarnagar', 'Periyar Nagar'], ['Chennimalai', 'Chenimalai'], ['Thanjavoor', 'Thanjavur'], ['Perundurai', 'Perunthurai'], ['Kozhikode', 'Calicut'], ['Gobichettipalayam', 'Gobichettipalaiyam'], ['Namakkal', 'Namakal']]) assert.ok(samePlace(a, b), `${a} / ${b}`)
})
test('different places are different', () => {
  for (const [a, b] of [['Erode', 'Salem'], ['Karur', 'Kadayur'], ['Chennai', 'Chennimalai'], ['Madurai', 'Madras'], ['Nagar', 'Periyar Nagar'], ['Theni', 'Thane'], ['Coimbatore', 'Cuddalore'], ['Gandhi Nagar', 'Periyar Nagar'], ['Trichy', 'Thrissur'], ['', 'Erode'], ['Tirunelveli', 'Tiruvallur'], ['Salem', 'Palem']]) assert.ok(!samePlace(a, b), `${a} / ${b}`)
})

const place = { accuracy: 20, text: 'Chennimalai, Tamil Nadu 638051', names: ['Chennimalai', 'Perundurai', 'Erode'], address: { currentCity: 'Perundurai', street: '', area: '', town: 'Chennimalai', state: 'Tamil Nadu', pin: '638051' } }
const form = (o) => ({ currentCity: 'Erode', street: '1 A Street', area: 'Main road', town: 'Chenimalai', state: 'Tamil Nadu', pin: '638051', ...o })
const result = (o, p) => compareAddress(form(o), { ...place, ...p }).result
test('whole address check', () => {
  assert.equal(result(), 'same')
  assert.equal(result({ pin: '638001' }), 'different')
  assert.equal(result({ pin: '638052' }, { accuracy: 1500 }), 'same')
  assert.equal(result({ pin: '600001' }, { accuracy: 1500 }), 'different')
  assert.equal(result({ town: 'Salem' }), 'different')
  assert.equal(result({ state: 'Kerala' }), 'different')
  assert.equal(result({ town: '' }), 'incomplete')
  assert.equal(result({}, { names: [], address: { currentCity: '', street: '', area: '', town: '', state: 'Tamil Nadu', pin: '' } }), 'unknown')
})
test('the lookup returns every name of the place', () => {
  const out = loadBackend().post({ action: 'locate', lat: 11.3, lng: 77.7 })
  assert.deepEqual(out.names, ['Periyar Nagar', 'Erode'])
})

test('the typed address must fit its PIN code', () => {
  const list = (p) => JSON.parse(fs.readFileSync(new URL(`../src/data/pins/${p.slice(0, 2)}.json`, import.meta.url)))
  const check = (pin, currentCity, town, area, state = 'Tamil Nadu') => { const r = checkPin({ pin, currentCity, town, area, state }, list(pin)); return r.ok || Object.keys(r.errors).join() }
  for (const a of [['638001', 'Erodu', 'erode', 'Main Road'], ['638051', 'Erode', 'Chenimalai', 'East Street'], ['638051', 'Erode', 'My Village', 'Basuvapatti'], ['600100', 'Chennai', 'Chennai', 'Medavakkam'], ['620001', 'Trichy', 'Trichy', 'Cantonment'], ['641601', 'Tirupur', 'Tiruppur', 'X Nagar'], ['643001', 'Ooty', 'Ooty', 'Charing Cross'], ['627811', 'Tenkasi', 'Tenkasi', 'Bazaar'], ['560001', 'Bangalore', 'Bengaluru', 'MG Road', 'Karnataka'], ['500081', 'Hyderabad', 'Hyderabad', 'Madhapur', 'Telangana'], ['110075', 'New Delhi', 'Delhi', 'Dwarka', 'Delhi'], ['605001', 'Pondicherry', 'Pondy', 'White Town', 'Puducherry']]) assert.equal(check(...a), true, a.join())
  assert.equal(check('638714', 'asd', 'asd', 'asd'), 'pin')
  assert.equal(check('638001', 'asd', 'asd', 'asd'), 'currentCity,town')
  assert.equal(check('638001', 'Chennai', 'Erode', 'Bazaar'), 'currentCity')
  assert.equal(check('682001', 'Kochi', 'Kochi', 'Fort'), 'state')
})

test('without Google, the PIN code is compared by distance', () => {
  const positions = JSON.parse(fs.readFileSync(new URL('../src/data/positions.json', import.meta.url)))
  const all = closestPins(positions, 11.1635, 77.6016) // Chennimalai post office
  assert.ok(all.slice(0, 3).some((p) => p.pin === '638051'))
  const near = Object.assign(all.slice(0, 8), { km: Object.fromEntries(all.map((p) => [p.pin, p.km])) })
  const result = (pin) => compareDistance({ pin }, near).result
  assert.deepEqual([result('638051'), result('638052'), result('600001'), result('636001'), result(''), result('638714')], ['same', 'same', 'different', 'different', 'incomplete', 'unknown'])
})

test('a new PIN code replaces the places of the old one, and keeps what fits', () => {
  const list = JSON.parse(fs.readFileSync(new URL('../src/data/pins/63.json', import.meta.url)))
  const old = { currentCity: 'Tiruppur', town: 'Kangayam', area: 'Kangayam North', state: 'Tamil Nadu' }
  assert.deepEqual(addressFromPin(old, '638051', list, old), { state: 'Tamil Nadu', currentCity: 'Erode', town: 'Chennimalai', area: '' })
  assert.deepEqual(addressFromPin({ currentCity: 'Erodu', town: 'Chenimalai', area: 'My Village', state: 'Kerala' }, '638051', list), { state: 'Tamil Nadu' })
  assert.deepEqual(addressFromPin({ currentCity: '', town: '', area: '', state: '' }, '638701', list), { state: 'Tamil Nadu', currentCity: 'Tiruppur', town: 'Kangayam' })
})

test('the place search finds towns and villages, also with other spellings', () => {
  const search = (text) => { const names = otherNames(text); return matchPlaces(names, [...new Set(names.map((n) => n[0]))].map((c) => JSON.parse(fs.readFileSync(new URL(`../src/data/places/${c}.json`, import.meta.url))))) }
  for (const [text, pin] of [['chenni', '638051'], ['Chenimalai', '638051'], ['kangeyam', '638701'], ['trichy', '620001'], ['perunthurai', '638052'], ['basuvapatti', '638051'], ['Erode', '638001'], ['vashi', '400703']]) assert.ok(search(text).some((p) => p.pin === pin), `${text}: ${search(text).map((p) => p.name + p.pin)}`)
  assert.deepEqual(search('zzzzq'), [])
})
