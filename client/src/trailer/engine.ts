import type { Trailer } from '@/api'
import { parseSpans, scheduleMusic, scheduleVoice, type VoiceSpan } from './audio'
import { drawCard, drawClipScene, drawPoster, fontOf, H, timeline, W } from './render'

let stopPlaying: (() => void) | null = null

const once = (target: EventTarget, event: string) =>
  new Promise<void>((resolve, reject) => {
    target.addEventListener(event, () => resolve(), { once: true })
    target.addEventListener(
      'error',
      () => {
        const err = (target as HTMLVideoElement).error
        reject(new Error(`Cannot load video (code ${err?.code}: ${err?.message || 'unsupported'})`))
      },
      { once: true },
    )
  })

export class TrailerEngine {
  private readonly ctx: CanvasRenderingContext2D
  private readonly timed
  private readonly videos = new Map<number, HTMLVideoElement>()
  private audio: AudioContext | null = null
  private voice: Promise<{ buffer: AudioBuffer; spans: VoiceSpan[] } | null> | null = null
  private frame = 0
  private onEnd: (() => void) | null = null

  constructor(
    canvas: HTMLCanvasElement,
    private readonly trailer: Trailer,
    private readonly title: string,
  ) {
    canvas.width = W
    canvas.height = H
    this.ctx = canvas.getContext('2d')!
    this.timed = timeline(trailer)
  }

  async load() {
    const font = fontOf(this.trailer.font)
    const texts = [this.title, ...this.trailer.scenes.map((s) => s.text ?? '')].join(' ')
    await Promise.all([
      document.fonts.load(`${font.weight} 40px "${font.family}"`, texts),
      document.fonts.load(`${font.weight} 40px "${font.family}"`, texts.toUpperCase()),
      ...this.trailer.scenes.map(async (scene, i) => {
        if (scene.kind !== 'clip' || !scene.clip) return
        const video = document.createElement('video')
        video.muted = true
        video.playsInline = true
        video.preload = 'auto'
        video.src = scene.clip
        this.videos.set(i, video)
        await once(video, 'loadeddata')
        video.currentTime = scene.start
        await once(video, 'seeked')
      }),
    ])
    this.drawPoster()
  }

  private loadVoice(ac: AudioContext) {
    const url = this.trailer.voice?.url
    if (!url) return Promise.resolve(null)
    this.voice ??= (async () => {
      try {
        const res = await fetch(url)
        if (!res.ok) throw new Error(`voice: ${res.status}`)
        const spans = parseSpans(res.headers.get('Voice-Segments'))
        return { buffer: await ac.decodeAudioData(await res.arrayBuffer()), spans }
      } catch (e) {
        console.warn('Trailer voice-over failed, playing without it', e)
        this.voice = null
        return null
      }
    })()
    return this.voice
  }

  async play(onEnd: () => void) {
    stopPlaying?.()
    stopPlaying = () => this.stop()
    this.onEnd = onEnd
    const ac = (this.audio = new AudioContext())
    const voice = await this.loadVoice(ac)
    if (this.audio !== ac) return

    const t0 = scheduleMusic(ac, this.trailer.music, this.timed.duration, voice?.spans)
    if (voice) scheduleVoice(ac, voice.buffer, t0)
    let active = -1

    const tick = () => {
      const ac = this.audio
      if (!ac) return
      const t = ac.currentTime - t0
      if (t >= this.timed.duration + 0.6) return this.stop()

      const i = Math.max(0, this.timed.scenes.findIndex((s) => t < s.end))
      const current = t >= this.timed.duration ? this.timed.scenes.length - 1 : i
      if (current !== active) {
        this.videos.get(active)?.pause()
        const video = this.videos.get(current)
        if (video) {
          video.playbackRate = this.timed.scenes[current]!.scene.speed
          void video.play()
        }
        active = current
      }

      const { scene, start } = this.timed.scenes[current]!
      const lt = Math.max(0, t - start)
      if (scene.kind === 'clip') drawClipScene(this.ctx, this.videos.get(current), scene, lt)
      else drawCard(this.ctx, scene, lt, this.trailer.font, current === this.timed.scenes.length - 1)
      this.frame = requestAnimationFrame(tick)
    }
    this.frame = requestAnimationFrame(tick)
  }

  stop() {
    cancelAnimationFrame(this.frame)
    void this.audio?.close()
    this.audio = null
    stopPlaying = null
    this.timed.scenes.forEach(({ scene }, i) => {
      const video = this.videos.get(i)
      if (!video) return
      video.pause()
      video.currentTime = scene.start
    })
    const first = this.videos.get(0)
    if (first) first.addEventListener('seeked', () => this.drawPoster(), { once: true })
    else this.drawPoster()
    const onEnd = this.onEnd
    this.onEnd = null
    onEnd?.()
  }

  dispose() {
    if (this.audio) this.stop()
    for (const video of this.videos.values()) {
      video.removeAttribute('src')
      video.load()
    }
    this.videos.clear()
  }

  private drawPoster() {
    const first = this.trailer.scenes[0]
    drawPoster(this.ctx, this.videos.get(0), first?.kind === 'clip' ? first : undefined, this.title, this.trailer.font)
  }
}
