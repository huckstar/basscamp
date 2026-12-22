import { BassCues } from './detect'
import { loadSeparator, type Request, type Reply } from './isolate'

const hints = new BassCues()
let split: Awaited<ReturnType<typeof loadSeparator>> | undefined
const send = (reply: Reply, transfer: Transferable[] = []) => self.postMessage(reply, { transfer })
self.onmessage = async (event: MessageEvent<Request>) => {
  try {
    const req = event.data
    if (req.type === 'load') {
      if (req.assets) split = await loadSeparator(req.assets)
      send({ type: 'ready' })
    } else {
      const bass = split ? split(req.channels, req.count) : req.channels
      hints.add(bass, req.offset)
      send(
        { type: 'output', bass, notes: req.final ? hints.finish() : undefined },
        bass.map((a) => a.buffer),
      )
    }
  } catch (error) {
    const detail = error instanceof Error ? error.message : 'Audio analysis failed.'
    send({ type: 'error', message: detail })
  }
}
