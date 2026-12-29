import type { Scene, Trailer } from '@/api'

export const W = 1280
export const H = 720

export interface TimedScene {
  scene: Scene
  start: number
  end: number
}

export function timeline(trailer: Trailer): { scenes: TimedScene[]; duration: number } {
  let t = 0
  const scenes = trailer.scenes.map((scene) => {
    const timed = { scene, start: t, end: t + scene.duration }
    t = timed.end
    return timed
  })
  return { scenes, duration: t }
}

const GRADES: Record<string, { filter: string; tint?: [string, GlobalCompositeOperation] }> = {
  'teal-orange': {
    filter: 'contrast(1.15) saturate(1.35)',
    tint: ['rgba(0, 110, 130, 0.35)', 'soft-light'],
  },
  noir: { filter: 'grayscale(1) contrast(1.4) brightness(0.85)' },
  warm: { filter: 'sepia(0.3) saturate(1.25) contrast(1.08)', tint: ['rgba(255, 140, 40, 0.18)', 'soft-light'] },
  cold: { filter: 'saturate(0.75) contrast(1.12) brightness(0.92)', tint: ['rgba(40, 90, 200, 0.3)', 'soft-light'] },
  bleach: { filter: 'saturate(0.35) contrast(1.45) brightness(1.05)' },
  vivid: { filter: 'saturate(1.6) contrast(1.1) brightness(1.05)' },
  sepia: { filter: 'sepia(0.75) contrast(1.15) brightness(0.95)', tint: ['rgba(140, 80, 20, 0.22)', 'soft-light'] },
  dream: { filter: 'brightness(1.08) contrast(0.92) blur(0.6px)', tint: ['rgba(255, 170, 210, 0.3)', 'soft-light'] },
  toxic: { filter: 'saturate(0.6) contrast(1.3) brightness(0.85)', tint: ['rgba(60, 150, 60, 0.4)', 'soft-light'] },
}

const FONTS: Record<string, { family: string; weight: number; upper: boolean }> = {
  oswald: { family: 'Oswald', weight: 700, upper: true },
  playfair: { family: 'Playfair Display', weight: 900, upper: false },
  russo: { family: 'Russo One', weight: 400, upper: true },
  cormorant: { family: 'Cormorant Garamond', weight: 700, upper: true },
  unbounded: { family: 'Unbounded', weight: 800, upper: false },
}

export const fontOf = (id: string) => FONTS[id] ?? FONTS.oswald!

const clamp01 = (x: number) => Math.min(1, Math.max(0, x))
const lerp = (a: number, b: number, p: number) => a + (b - a) * p
const easeOut = (p: number) => 1 - (1 - p) ** 3
const hash01 = (n: number) => {
  const x = Math.sin(n * 12.9898) * 43758.5453
  return x - Math.floor(x)
}

function drawBackdrop(ctx: CanvasRenderingContext2D) {
  const g = ctx.createRadialGradient(W / 2, H / 2, 0, W / 2, H / 2, W * 0.7)
  g.addColorStop(0, '#2a2a33')
  g.addColorStop(1, '#050507')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, W, H)
}

export function drawFrame(
  ctx: CanvasRenderingContext2D,
  video: HTMLVideoElement | undefined,
  scene: Scene,
  zoom: number,
  shiftX = 0,
  blur = 0,
) {
  ctx.save()
  if (video && video.readyState >= 2) {
    const grade = GRADES[scene.grade ?? '']
    const filter = [grade?.filter, blur > 0 ? `blur(${blur}px)` : ''].filter(Boolean).join(' ')
    ctx.filter = filter || 'none'
    const w = W * zoom
    const h = H * zoom
    ctx.drawImage(video, (W - w) / 2 + shiftX, (H - h) / 2, w, h)
    ctx.filter = 'none'
    if (grade?.tint) {
      ctx.globalCompositeOperation = grade.tint[1]
      ctx.fillStyle = grade.tint[0]
      ctx.fillRect(0, 0, W, H)
    }
  } else {
    drawBackdrop(ctx)
  }
  ctx.restore()
}

export function drawLens(ctx: CanvasRenderingContext2D) {
  const g = ctx.createRadialGradient(W / 2, H / 2, H * 0.35, W / 2, H / 2, W * 0.75)
  g.addColorStop(0, 'rgba(0,0,0,0)')
  g.addColorStop(1, 'rgba(0,0,0,0.7)')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, W, H)
  ctx.fillStyle = '#000'
  const bar = H * 0.07
  ctx.fillRect(0, 0, W, bar)
  ctx.fillRect(0, H - bar, W, bar)
}

function overlay(ctx: CanvasRenderingContext2D, color: string, alpha: number) {
  if (alpha <= 0) return
  ctx.save()
  ctx.globalAlpha = clamp01(alpha)
  ctx.fillStyle = color
  ctx.fillRect(0, 0, W, H)
  ctx.restore()
}

function glitch(ctx: CanvasRenderingContext2D, lt: number) {
  const strength = 1 - lt / 0.35
  if (strength <= 0) return
  const step = Math.floor(lt * 24)
  ctx.save()
  for (let i = 0; i < 7; i++) {
    const y = hash01(step * 31 + i) * H
    const h = 8 + hash01(step * 17 + i) * 60
    const dx = (hash01(step * 7 + i) - 0.5) * 160 * strength
    ctx.drawImage(ctx.canvas, 0, y, W, h, dx, y, W, h)
  }
  ctx.globalCompositeOperation = 'screen'
  ctx.globalAlpha = 0.35 * strength
  ctx.fillStyle = step % 2 ? '#ff2050' : '#20e0ff'
  ctx.fillRect(0, 0, W, H)
  ctx.restore()
}

export function drawClipScene(ctx: CanvasRenderingContext2D, video: HTMLVideoElement | undefined, scene: Scene, lt: number) {
  const p = clamp01(lt / scene.duration)
  const whip = scene.transition === 'whip' ? 1 - easeOut(clamp01(lt / 0.3)) : 0
  drawFrame(ctx, video, scene, lerp(scene.zoomFrom, scene.zoomTo, p), whip * W * 0.35, whip * 14)
  if (scene.transition === 'glitch') glitch(ctx, lt)
  drawLens(ctx)
  if (scene.transition === 'fade') overlay(ctx, '#000', 1 - lt / 0.4)
  if (scene.transition === 'flash') overlay(ctx, '#fff', 1 - lt / 0.25)
  overlay(ctx, '#000', 1 - (scene.duration - lt) / 0.15)
}

function layout(ctx: CanvasRenderingContext2D, text: string, maxSize: number, font: string, weight: number) {
  const fits = (lines: string[], size: number) => {
    ctx.font = `${weight} ${size}px "${font}"`
    return lines.every((l) => ctx.measureText(l).width <= W * 0.82)
  }
  for (let size = maxSize; size >= 28; size -= 4) {
    if (fits([text], size)) return { lines: [text], size }
    if (size <= maxSize * 0.7) {
      const words = text.split(' ')
      const half = Math.ceil(words.length / 2)
      const lines = [words.slice(0, half).join(' '), words.slice(half).join(' ')].filter(Boolean)
      if (fits(lines, size)) return { lines, size }
    }
  }
  return { lines: [text], size: 28 }
}

export function drawCard(ctx: CanvasRenderingContext2D, scene: Scene, lt: number, fontId: string, final: boolean) {
  const font = fontOf(fontId)
  const p = clamp01(lt / scene.duration)
  const raw = scene.text ?? ''
  const [first, second] = (font.upper ? raw.toUpperCase() : raw).split('\n')

  ctx.save()
  drawBackdrop(ctx)
  overlay(ctx, '#000', 0.55)

  const fadeOut = final ? 1 : clamp01((scene.duration - lt) / 0.2)
  let alpha = clamp01(lt / 0.35) * fadeOut
  let scale = 1
  let spacing = 2
  let rise = 0
  let shown = 1
  if (scene.animation === 'zoom') scale = lerp(1.18, 1, easeOut(clamp01(lt / (final ? 1.2 : scene.duration))))
  if (scene.animation === 'spread') spacing = lerp(0, 18, easeOut(p))
  if (scene.animation === 'fade') alpha = clamp01(lt / 0.5) * fadeOut
  if (scene.animation === 'rise') rise = lerp(45, 0, easeOut(clamp01(lt / 0.6)))
  if (scene.animation === 'flicker' && lt < 0.6) alpha = hash01(Math.floor(lt * 22)) > 0.45 ? fadeOut : 0.08
  if (scene.animation === 'type') {
    alpha = fadeOut
    shown = clamp01(lt / (scene.duration * 0.6))
  }
  const typed = (line: string) => line.slice(0, Math.ceil(line.length * shown))

  ctx.translate(W / 2, H / 2 + rise)
  ctx.scale(scale, scale)
  ctx.globalAlpha = alpha
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.letterSpacing = `${spacing}px`
  ctx.fillStyle = '#f5f1e8'
  if (final) {
    ctx.shadowColor = 'rgba(255, 200, 120, 0.55)'
    ctx.shadowBlur = 30
  }

  if (second !== undefined) {
    ctx.font = `${font.weight} 30px "${font.family}"`
    ctx.fillStyle = '#b9b2a3'
    ctx.fillText(first ?? '', 0, -50)
    const { lines, size } = layout(ctx, second, 78, font.family, font.weight)
    ctx.fillStyle = '#f5f1e8'
    ctx.font = `${font.weight} ${size}px "${font.family}"`
    lines.forEach((l, i) => ctx.fillText(typed(l), 0, 20 + i * size * 1.1))
  } else {
    const { lines, size } = layout(ctx, first ?? '', final ? 110 : 70, font.family, font.weight)
    ctx.font = `${font.weight} ${size}px "${font.family}"`
    const top = (-(lines.length - 1) * size * 1.1) / 2
    lines.forEach((l, i) => ctx.fillText(typed(l), 0, top + i * size * 1.1))
  }
  ctx.restore()
  drawLens(ctx)
}

export function drawPoster(ctx: CanvasRenderingContext2D, video: HTMLVideoElement | undefined, first: Scene | undefined, title: string, fontId: string) {
  const font = fontOf(fontId)
  if (first) drawFrame(ctx, video, first, first.zoomFrom)
  else drawBackdrop(ctx)
  drawLens(ctx)
  overlay(ctx, '#000', 0.35)
  ctx.save()
  const text = font.upper ? title.toUpperCase() : title
  const { lines, size } = layout(ctx, text, 96, font.family, font.weight)
  ctx.font = `${font.weight} ${size}px "${font.family}"`
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillStyle = '#f5f1e8'
  ctx.shadowColor = 'rgba(0,0,0,0.8)'
  ctx.shadowBlur = 24
  const top = H / 2 - ((lines.length - 1) * size * 1.1) / 2
  lines.forEach((l, i) => ctx.fillText(l, W / 2, top + i * size * 1.1))
  ctx.restore()
}
