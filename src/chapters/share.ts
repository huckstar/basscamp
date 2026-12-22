import { songs } from '../music/course'

// This is the canonical public build. Override for an independently hosted copy.
const publicRoot =
  import.meta.env.VITE_BASSCAMP_URL || 'https://basscamp.quicksage8192.chatgpt.site/'

export const newLibraryLink = (search: string) =>
  new URLSearchParams(search).get('library') === 'new'

// Keep the collection URL shareable while it is open. Only put a public
// collection in the address, never the learner's search or saved titles.
export function showNewLibraryLink(visible: boolean) {
  const url = new URL(window.location.href)
  if (url.protocol === 'file:' || url.searchParams.has('play')) return
  if (visible === newLibraryLink(url.search)) return
  if (visible) url.searchParams.set('library', 'new')
  else url.searchParams.delete('library')
  try {
    window.history.replaceState(null, '', url.href)
  } catch {
    // Restricted embedded browsers can disallow history changes.
  }
}

export function sharedSong(search: string) {
  const id = new URLSearchParams(search).get('play')
  return songs.find((song) => song.id === id)
}

export function songLink(id: string) {
  const url = new URL(publicRoot)
  url.search = ''
  url.hash = ''
  if (songs.some((song) => song.id === id)) url.searchParams.set('play', id)
  return url.href
}
