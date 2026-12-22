import { API } from '../src/cloud/protocol'
import { progressAPI, type Database } from './progress'

type Asset = { type: string; data?: string; hash?: string }
declare const __FILES__: Record<string, Asset>
const assets = __FILES__
interface Environment {
  DB: Database
  ASSETS?: { fetch(request: Request): Promise<Response> }
}

// The UI is bundled at build time. Audio and model files are normal static
// assets. If a host lacks an assets binding, use only integrity-checked public
// media from the matching Pages edition. Never forward incoming headers or URLs.
export default {
  async fetch(req: Request, env: Environment) {
    const { pathname, searchParams } = new URL(req.url)
    if (pathname === API) return progressAPI(req, env.DB)
    if (req.method !== 'GET' && req.method !== 'HEAD')
      return new Response('Method not allowed', { status: 405 })
    const path = pathname === '/' ? '/index.html' : pathname
    const asset = Object.hasOwn(assets, path) ? assets[path] : undefined
    if (!asset) return new Response('Not found', { status: 404 })
    const headers = new Headers({
      'Content-Type': asset.type,
      'X-Content-Type-Options': 'nosniff',
      'Referrer-Policy': 'no-referrer',
      'Cache-Control': path === '/index.html' ? 'no-store' : 'public, max-age=86400',
    })
    if (searchParams.has('bc_link') || searchParams.has('bc_login')) {
      headers.set('Content-Security-Policy', "frame-ancestors 'none'")
    }
    if (req.method === 'HEAD') return new Response(null, { headers })
    if (asset.data) {
      const bytes = Uint8Array.from(atob(asset.data), (c) => c.charCodeAt(0))
      return new Response(bytes, { headers })
    }
    if (env.ASSETS) {
      const res = await env.ASSETS.fetch(req)
      if (res.ok) return res
    }
    const res = await fetch('https://huckstar.github.io/basscamp' + path, { redirect: 'error' })
    if (res.ok) {
      const data = await res.arrayBuffer()
      const sum = await crypto.subtle.digest('SHA-256', data)
      const hash = Array.from(new Uint8Array(sum), (b) => b.toString(16).padStart(2, '0')).join('')
      if (hash === asset.hash) return new Response(data, { headers })
    }
    return new Response('Media unavailable', { status: 503 })
  },
}
