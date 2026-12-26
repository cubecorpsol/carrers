import { matchPlaces, otherNames } from './matchPlace.js'

const files = import.meta.glob('../data/places/*.json', { import: 'default' })

// Finds towns and villages by the first letters of their name. Everything happens in the browser.
export async function searchPlaces(text) {
  const names = otherNames(text)
  const letters = [...new Set(names.map((n) => n[0]))].filter((c) => files[`../data/places/${c}.json`])
  const lists = await Promise.all(letters.map((c) => files[`../data/places/${c}.json`]()))
  return matchPlaces(names, lists)
}
