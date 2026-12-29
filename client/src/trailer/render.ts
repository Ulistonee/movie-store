import type { Scene, Trailer } from '@/api'

export const W = 1280
export const H = 720

export interface TimedScene {
  scene: Scene
  start: number
  end: number
}

/** Absolute start and end of each scene. */
export function timeline(trailer: Trailer): { scenes: TimedScene[]; duration: number } {
  let t = 0
  const scenes = trailer.scenes.map((scene) => {
    const timed = { scene, start: t, end: t + scene.duration }
    t = timed.end
    return timed
  })
  return { scenes, duration: t }
}

/** Server ids -> canvas filters. The server picks the id, the player only maps it. */
const GRADES: Record<string, { filter: string; tint?: [string, GlobalCompositeOperation] }> = {
  'teal-orange': {
    filter: 'contrast(1.15) saturate(1.35)',
    tint: ['rgba(0, 110, 130, 0.35)', 'soft-light'],
  },
  noir: { filter: 'grayscale(1) contrast(1.4) brightness(0.85)' },
  warm: { filter: 'sepia(0.3) saturate(1.25) contrast(1.08)', tint: ['rgba(255, 140, 40, 0.18)', 'soft-light'] },
  cold: { filter: 'saturate(0.75) contrast(1.12) brightness(0.92)', tint: ['rgba(40, 90, 200, 0.3)', 'soft-light'] },
  bleach: { filter: 'saturate(0.35) contrast(1.45) brightness(1.05)' },
}

const FONTS: Record<string, { family: string; weight: number; upper: boolean }> = {
  oswald: { family: 'Oswald', weight: 700, upper: true },
  playfair: { family: 'Playfair Display', weight: 900, upper: false },
  russo: { family: 'Russo One', weight: 400, upper: true },
}

export const fontOf = (id: string) => FONTS[id] ?? FONTS.oswald!

const clamp01 = (x: number) => Math.min(1, Math.max(0, x))
const lerp = (a: number, b: number, p: number) => a + (b - a) * p
const easeOut = (p: number) => 1 - (1 - p) ** 3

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
) {
  ctx.save()
  if (video && video.readyState >= 2) {
    const grade = GRADES[scene.grade ?? '']
    ctx.filter = grade?.filter ?? 'none'
    const w = W * zoom
    const h = H * zoom
    ctx.drawImage(video, (W - w) / 2, (H - h) / 2, w, h)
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

/** Vignette and letterbox bars: what makes a frame read as "cinema". */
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

export function drawClipScene(ctx: CanvasRenderingContext2D, video: HTMLVideoElement | undefined, scene: Scene, lt: number) {
  const p = clamp01(lt / scene.duration)
  drawFrame(ctx, video, scene, lerp(scene.zoomFrom, scene.zoomTo, p))
  drawLens(ctx)
  if (scene.transition === 'fade') overlay(ctx, '#000', 1 - lt / 0.4)
  if (scene.transition === 'flash') overlay(ctx, '#fff', 1 - lt / 0.25)
  overlay(ctx, '#000', 1 - (scene.duration - lt) / 0.15) // dip to black before the next scene
}

/** Splits text into lines and picks a size so that every line fits the frame. */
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
  if (scene.animation === 'zoom') scale = lerp(1.18, 1, easeOut(clamp01(lt / (final ? 1.2 : scene.duration))))
  if (scene.animation === 'spread') spacing = lerp(0, 18, easeOut(p))
  if (scene.animation === 'fade') alpha = clamp01(lt / 0.5) * fadeOut

  ctx.translate(W / 2, H / 2)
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
    // "STARRING / Name": small caption above a big name.
    ctx.font = `${font.weight} 30px "${font.family}"`
    ctx.fillStyle = '#b9b2a3'
    ctx.fillText(first ?? '', 0, -50)
    const { lines, size } = layout(ctx, second, 78, font.family, font.weight)
    ctx.fillStyle = '#f5f1e8'
    ctx.font = `${font.weight} ${size}px "${font.family}"`
    lines.forEach((l, i) => ctx.fillText(l, 0, 20 + i * size * 1.1))
  } else {
    const { lines, size } = layout(ctx, first ?? '', final ? 110 : 70, font.family, font.weight)
    ctx.font = `${font.weight} ${size}px "${font.family}"`
    const top = (-(lines.length - 1) * size * 1.1) / 2
    lines.forEach((l, i) => ctx.fillText(l, 0, top + i * size * 1.1))
  }
  ctx.restore()
  drawLens(ctx)
}

/** Stop frame: the first clip at its start, graded, with the title on top. */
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
