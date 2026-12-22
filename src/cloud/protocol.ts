// The two public deployments share one Sites identity provider and database.
// Never derive a return destination from incoming links.
export const HOME = 'https://basscamp.quicksage8192.chatgpt.site'
export const PAGES = 'https://huckstar.github.io'
export const PAGES_PATH = '/basscamp/'
export const API = '/api/progress'
export const validSecret = (value: unknown): value is string =>
  typeof value === 'string' && /^[a-f0-9]{64}$/.test(value) && value.length === 64
const toHex = (bytes: Uint8Array) =>
  Array.from(bytes, (n) => n.toString(16).padStart(2, '0')).join('')
export const random = () => toHex(crypto.getRandomValues(new Uint8Array(32)))
export async function digest(value: string) {
  return toHex(
    new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(value))),
  )
}
export const loginPath = (step: 'link' | 'login', state: string) => {
  if (!validSecret(state)) throw new Error('Invalid sign-in request.')
  return HOME + '/signin-with-chatgpt?return_to=' + encodeURIComponent('/?bc_' + step + '=' + state)
}
export const signOutPath = HOME + '/signout-with-chatgpt?return_to=%2F'
export const linkReturn = (state: string, code?: string) => {
  if (!validSecret(state) || (code !== undefined && !validSecret(code)))
    throw new Error('Invalid return link.')
  return PAGES + PAGES_PATH + '#bc_state=' + state + (code ? '&bc_code=' + code : '&bc_cancel=1')
}
