import { useCallback, useEffect, useRef, useState } from 'react'
import { unlock } from './engine'
import { analysisSize, OnsetTracker, type InputFrame } from './pitch'

type Status = 'off' | 'requesting' | 'on' | 'error'
export const initialFrame: InputFrame = { pitch: null, attack: false, level: 0, when: 0 }
function reason(e: unknown) {
  if (!(e instanceof Error)) return 'Could not start the microphone. Connect an input and try again.'
  if (e.name === 'NotAllowedError' || e.name === 'SecurityError')
    return 'Microphone access is blocked. Allow it in your browser’s site settings and try again. If this is an embedded preview, open it in a new tab.'
  if (e.name === 'NotFoundError' || e.name === 'OverconstrainedError')
    return 'No input found. Connect a microphone or an audio interface and try again.'
  if (e.name === 'NotReadableError' || e.name === 'AbortError')
    return 'Another app may be using your microphone. Close it and try again.'
  return e.message
}
export function useBassInput() {
  const [status, setStatus] = useState<Status>('off')
  const [error, setError] = useState('')
  const [frame, setFrame] = useState(initialFrame)
  const [device, setDevice] = useState('')
  const [inputs, setInputs] = useState<MediaDeviceInfo[]>([])
  const id = useRef(0),
    stopper = useRef<() => void>(() => {})
  const handler = useRef<(frame: InputFrame) => void>(() => {})
  const threshold = useRef(0.003)
  const stop = useCallback(() => {
    id.current++
    stopper.current()
    stopper.current = () => {}
    setStatus('off')
    setFrame(initialFrame)
    setDevice('')
    setError('')
  }, [])
  const start = useCallback(
    async (deviceId?: string) => {
      stop()
      const token = id.current
      setStatus('requesting')
      try {
        if (!navigator.mediaDevices?.getUserMedia)
          throw new Error(
            'Microphones require a secure browser tab. Open the HTTPS preview directly or use localhost. Tap mode is available here.',
          )
        const c = unlock()
        const stream = await navigator.mediaDevices.getUserMedia({
          audio: {
            deviceId: deviceId ? { exact: deviceId } : undefined,
            channelCount: { ideal: 1 },
            echoCancellation: false,
            noiseSuppression: false,
            autoGainControl: false,
          },
          video: false,
        })
        const release = () => stream.getTracks().forEach((t) => t.stop())
        if (token !== id.current) {
          release()
          return false
        }
        stopper.current = release
        const source = c.createMediaStreamSource(stream)
        const filter = c.createBiquadFilter()
        filter.type = 'highpass'
        filter.frequency.value = 29
        filter.Q.value = 0.65
        const low = c.createBiquadFilter()
        low.type = 'lowpass'
        low.frequency.value = 1450
        low.Q.value = 0.65
        const analyser = c.createAnalyser()
        const windowSize = analysisSize(c.sampleRate)
        analyser.fftSize = windowSize
        analyser.smoothingTimeConstant = 0
        // The live input terminates at the analyser. Never monitor through
        // the speakers, record, or transmit user audio.
        source.connect(filter).connect(low).connect(analyser)
        const tracker = new OnsetTracker(c.sampleRate, windowSize)
        const samples = new Float32Array(windowSize)
        let raf = 0,
          lastPaint = -1,
          lastFrame = -1
        const track = stream.getAudioTracks()[0]
        const lost = () => {
          if (token !== id.current) return
          stop()
          setError('Your audio input disconnected. Connect it again or switch to tapping.')
          setStatus('error')
        }
        track.addEventListener('ended', lost)
        setDevice(track.getSettings().deviceId ?? '')
        void navigator.mediaDevices
          .enumerateDevices?.()
          .then((devices) => {
            if (token === id.current) setInputs(devices.filter((d) => d.kind === 'audioinput'))
          })
          .catch(() => {})
        function update() {
          if (token !== id.current) return
          const time = c.currentTime
          if (time - lastFrame > 0.011) {
            lastFrame = time
            analyser.getFloatTimeDomainData(samples)
            const next = tracker.frame(samples, time, threshold.current)
            if (next.attack) handler.current(next)
            if (next.attack || time - lastPaint >= 0.05) {
              setFrame(next)
              lastPaint = time
            }
          }
          raf = requestAnimationFrame(update)
        }
        stopper.current = () => {
          cancelAnimationFrame(raf)
          track.removeEventListener('ended', lost)
          source.disconnect()
          filter.disconnect()
          low.disconnect()
          release()
        }
        setStatus('on')
        update()
        return true
      } catch (e) {
        if (token === id.current) {
          stopper.current()
          setError(reason(e))
          setStatus('error')
        }
        return false
      }
    },
    [stop],
  )
  useEffect(() => {
    const hide = () => {
      if (document.hidden) stop()
    }
    document.addEventListener('visibilitychange', hide)
    window.addEventListener('pagehide', stop)
    return () => {
      document.removeEventListener('visibilitychange', hide)
      window.removeEventListener('pagehide', stop)
      stop()
    }
  }, [stop])
  return { status, on: status === 'on', start, stop, handler, frame, error, inputs, device, threshold }
}
export type Microphone = ReturnType<typeof useBassInput>
