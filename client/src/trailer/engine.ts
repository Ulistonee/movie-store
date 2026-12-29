import type { Trailer } from '@/api'
import { scheduleMusic } from './audio'
import { drawCard, drawClipScene, drawPoster, fontOf, H, timeline, W } from './render'

/** Clips come as .mp4 (H.264) with a .webm (VP9) copy for browsers that lack H.264. */
const useWebm =
  typeof document !== 'undefined' &&
  document.createElement('video').canPlayType('video/mp4; codecs="avc1.64001F"') === ''
const clipUrl = (url: string) => (useWebm ? url.replace(/\.mp4$/, '.webm') : url)

/** Only one trailer plays at a time on the page: this stops the one that plays. */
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
  /** One video element per clip scene, already seeked to the scene start. */
  private readonly videos = new Map<number, HTMLVideoElement>()
  private audio: AudioContext | null = null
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

  /** Loads fonts and every clip before the first frame, then draws the stop frame. */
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
        video.src = clipUrl(scene.clip)
        this.videos.set(i, video)
        await once(video, 'loadeddata')
        video.currentTime = scene.start
        await once(video, 'seeked')
      }),
    ])
    this.drawPoster()
  }

  /** Must be called from a click: browsers start audio only after a user gesture. */
  play(onEnd: () => void) {
    stopPlaying?.()
    stopPlaying = () => this.stop()
    this.onEnd = onEnd
    this.audio = new AudioContext()
    const t0 = scheduleMusic(this.audio, this.trailer.music, this.timed.duration)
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

  /** Stops sound and video and returns to the stop frame. */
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
    // Draw once the first clip is back at its start.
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
