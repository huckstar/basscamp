import { songs } from '../music/course'

// This is the canonical public build. Override for an independently hosted copy.
const publicRoot =
  import.meta.env.VITE_BASSCAMP_URL || 'https://basscamp.quicksage8192.chatgpt.site/'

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
