import type { Music } from '@/api'

const hz = (midi: number) => 440 * 2 ** ((midi - 69) / 12)

const CHORDS: Record<string, number[]> = {
  minor: [0, 3, 7],
  dark: [0, 1, 7],
  epic: [0, 7, 12],
}

/** Noise from a fixed LCG: the player makes no random decisions of its own. */
function noiseBuffer(ac: BaseAudioContext, seconds: number, seed: number) {
  const buffer = ac.createBuffer(1, Math.ceil(ac.sampleRate * seconds), ac.sampleRate)
  const data = buffer.getChannelData(0)
  let s = seed >>> 0 || 1
  for (let i = 0; i < data.length; i++) {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0
    data[i] = s / 2 ** 31 - 1
  }
  return buffer
}

/**
 * Schedules the whole score: pad and pulse, a riser, a short silence, then the hit on the title.
 * Returns the context time that is t = 0 of the trailer.
 */
export function scheduleMusic(ac: AudioContext, music: Music, duration: number): number {
  const t0 = ac.currentTime + 0.08
  const end = t0 + duration + 1.5
  const hit = t0 + music.hitAt
  const silence = hit - 0.18
  const chord = CHORDS[music.mood] ?? CHORDS.minor!
  const root = music.rootNote
  const beat = 60 / music.bpm

  const master = ac.createGain()
  master.gain.value = 0.7
  const comp = ac.createDynamicsCompressor()
  master.connect(comp).connect(ac.destination)

  // Pad: detuned saws through a lowpass that opens towards the hit.
  const lp = ac.createBiquadFilter()
  lp.type = 'lowpass'
  lp.frequency.setValueAtTime(180, t0)
  lp.frequency.exponentialRampToValueAtTime(2200, silence)
  const pad = ac.createGain()
  pad.gain.setValueAtTime(0, t0)
  pad.gain.linearRampToValueAtTime(0.16, t0 + 1.2)
  pad.gain.setValueAtTime(0.16, silence - 0.04)
  pad.gain.linearRampToValueAtTime(0, silence)
  lp.connect(pad).connect(master)
  for (const interval of chord) {
    for (const detune of [-8, 8]) {
      const osc = ac.createOscillator()
      osc.type = 'sawtooth'
      osc.frequency.value = hz(root + 12 + interval)
      osc.detune.value = detune
      osc.connect(lp)
      osc.start(t0)
      osc.stop(silence + 0.05)
    }
  }

  // Pulse: a low thump on every beat, faster in the last bar before the hit.
  const thump = (at: number, level: number) => {
    const osc = ac.createOscillator()
    const g = ac.createGain()
    osc.frequency.setValueAtTime(120, at)
    osc.frequency.exponentialRampToValueAtTime(42, at + 0.18)
    g.gain.setValueAtTime(level, at)
    g.gain.exponentialRampToValueAtTime(0.001, at + 0.3)
    osc.connect(g).connect(master)
    osc.start(at)
    osc.stop(at + 0.32)
  }
  const accel = silence - beat * 2
  for (let t = t0 + 0.4; t < accel; t += beat) thump(t, 0.55)
  for (let t = accel; t < silence - 0.05; t += beat / 4) thump(t, 0.35)

  // Riser: filtered noise sweeping up into the silence.
  const riseFrom = Math.max(t0, silence - 1.8)
  const noise = ac.createBufferSource()
  noise.buffer = noiseBuffer(ac, 2.5, root * 7919 + music.bpm)
  const bp = ac.createBiquadFilter()
  bp.type = 'bandpass'
  bp.Q.value = 1.5
  bp.frequency.setValueAtTime(300, riseFrom)
  bp.frequency.exponentialRampToValueAtTime(5000, silence)
  const rg = ac.createGain()
  rg.gain.setValueAtTime(0.0001, riseFrom)
  rg.gain.exponentialRampToValueAtTime(0.4, silence - 0.02)
  rg.gain.linearRampToValueAtTime(0, silence)
  noise.connect(bp).connect(rg).connect(master)
  noise.start(riseFrom)
  noise.stop(silence + 0.05)

  // Hit: a brass-like "braam" an octave down, a sub drop and a noise burst.
  const braamLp = ac.createBiquadFilter()
  braamLp.type = 'lowpass'
  braamLp.frequency.setValueAtTime(2600, hit)
  braamLp.frequency.exponentialRampToValueAtTime(160, hit + 2.4)
  const braam = ac.createGain()
  braam.gain.setValueAtTime(0.5, hit)
  braam.gain.exponentialRampToValueAtTime(0.001, end)
  braamLp.connect(braam).connect(master)
  for (const interval of chord) {
    for (const detune of [-12, 0, 12]) {
      const osc = ac.createOscillator()
      osc.type = 'sawtooth'
      osc.frequency.value = hz(root - 12 + interval)
      osc.detune.value = detune
      osc.connect(braamLp)
      osc.start(hit)
      osc.stop(end)
    }
  }
  const sub = ac.createOscillator()
  const subG = ac.createGain()
  sub.frequency.setValueAtTime(90, hit)
  sub.frequency.exponentialRampToValueAtTime(28, hit + 1.6)
  subG.gain.setValueAtTime(0.9, hit)
  subG.gain.exponentialRampToValueAtTime(0.001, hit + 2)
  sub.connect(subG).connect(master)
  sub.start(hit)
  sub.stop(hit + 2.05)

  const burst = ac.createBufferSource()
  burst.buffer = noiseBuffer(ac, 0.6, root * 104729 + 17)
  const bg = ac.createGain()
  bg.gain.setValueAtTime(0.5, hit)
  bg.gain.exponentialRampToValueAtTime(0.001, hit + 0.5)
  burst.connect(bg).connect(master)
  burst.start(hit)

  return t0
}
