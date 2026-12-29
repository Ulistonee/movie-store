import type { Music } from '@/api'

const hz = (midi: number) => 440 * 2 ** ((midi - 69) / 12)

const CHORDS: Record<string, number[]> = {
  minor: [0, 3, 7],
  dark: [0, 1, 7],
  epic: [0, 7, 12],
  bright: [0, 4, 7],
  tender: [0, 4, 7, 11],
  tense: [0, 3, 6],
}

const PULSE: Record<string, number> = { tender: 0.35, bright: 0.75 }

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

export interface VoiceSpan {
  from: number
  to: number
}

export function parseSpans(header: string | null): VoiceSpan[] {
  return (header ?? '')
    .split(',')
    .map((part) => part.split('-').map(Number))
    .filter((p): p is [number, number] => p.length === 2 && p.every(Number.isFinite))
    .map(([from, to]) => ({ from, to }))
}

const SCALES: Record<string, number[]> = {
  minor: [0, 2, 3, 5, 7, 8, 10],
  dark: [0, 1, 3, 5, 7, 8, 10],
  epic: [0, 2, 3, 5, 7, 9, 10],
  bright: [0, 2, 4, 5, 7, 9, 11],
  tender: [0, 2, 4, 5, 7, 9, 11],
  tense: [0, 2, 3, 5, 7, 8, 11],
}

interface Score {
  ac: AudioContext
  out: AudioNode
  music: Music
  t0: number
  silence: number
  hit: number
  end: number
  root: number
  chord: number[]
  scale: number[]
  beat: number
  pulse: number
}

function step(scale: number[], n: number) {
  const octave = Math.floor(n / scale.length)
  return scale[n - octave * scale.length]! + 12 * octave
}

function lowpass(s: Score, from: number, to?: number, until?: number) {
  const f = s.ac.createBiquadFilter()
  f.type = 'lowpass'
  f.frequency.setValueAtTime(from, s.t0)
  if (to && until) f.frequency.exponentialRampToValueAtTime(to, until)
  return f
}

function note(
  s: Score,
  o: {
    freq: number
    at: number
    dur: number
    level: number
    type?: OscillatorType
    attack?: number
    hold?: boolean
    detune?: number
    dest?: AudioNode
  },
) {
  const osc = s.ac.createOscillator()
  const g = s.ac.createGain()
  const attack = o.attack ?? 0.004
  osc.type = o.type ?? 'sine'
  osc.frequency.value = o.freq
  osc.detune.value = o.detune ?? 0
  g.gain.setValueAtTime(0.0001, o.at)
  g.gain.linearRampToValueAtTime(o.level, o.at + attack)
  if (o.hold) {
    g.gain.setValueAtTime(o.level, o.at + Math.max(attack, o.dur - 0.12))
    g.gain.linearRampToValueAtTime(0.0001, o.at + o.dur)
  } else {
    g.gain.exponentialRampToValueAtTime(0.0001, o.at + o.dur)
  }
  osc.connect(g).connect(o.dest ?? s.out)
  osc.start(o.at)
  osc.stop(o.at + o.dur + 0.02)
  return osc
}

function noise(
  s: Score,
  at: number,
  dur: number,
  level: number,
  type: BiquadFilterType,
  freq: number,
  seed: number,
) {
  const src = s.ac.createBufferSource()
  src.buffer = noiseBuffer(s.ac, dur + 0.02, seed)
  const f = s.ac.createBiquadFilter()
  f.type = type
  f.frequency.value = freq
  const g = s.ac.createGain()
  g.gain.setValueAtTime(level, at)
  g.gain.exponentialRampToValueAtTime(0.0001, at + dur)
  src.connect(f).connect(g).connect(s.out)
  src.start(at)
}

function drum(s: Score, at: number, level: number, from: number, to: number, dur: number) {
  const osc = note(s, { freq: from, at, dur, level })
  osc.frequency.setValueAtTime(from, at)
  osc.frequency.exponentialRampToValueAtTime(to, at + dur * 0.6)
}

function bedGain(s: Score, level: number, fadeIn: number) {
  const g = s.ac.createGain()
  g.gain.setValueAtTime(0, s.t0)
  g.gain.linearRampToValueAtTime(level, s.t0 + fadeIn)
  g.gain.setValueAtTime(level, s.silence - 0.04)
  g.gain.linearRampToValueAtTime(0, s.silence)
  g.connect(s.out)
  return g
}

function grid(from: number, to: number, every: number, play: (at: number, i: number) => void) {
  for (let i = 0, t = from; t < to; i++, t = from + i * every) play(t, i)
}

const BEDS: Record<string, (s: Score) => void> = {
  pad(s) {
    const lp = lowpass(s, 180, 2200, s.silence)
    lp.connect(bedGain(s, 0.12, 1.2))
    for (const interval of s.chord)
      for (const detune of [-8, 8])
        note(s, {
          freq: hz(s.root + 12 + interval),
          at: s.t0,
          dur: s.silence - s.t0 + 0.05,
          level: 1,
          type: 'sawtooth',
          detune,
          hold: true,
          dest: lp,
        })
  },
  drone(s) {
    const lp = lowpass(s, 380, 1100, s.silence)
    const lfo = s.ac.createOscillator()
    const depth = s.ac.createGain()
    lfo.frequency.value = 0.3
    depth.gain.value = 160
    lfo.connect(depth).connect(lp.frequency)
    lfo.start(s.t0)
    lfo.stop(s.silence)
    lp.connect(bedGain(s, 0.3, 1.6))
    const dur = s.silence - s.t0 + 0.05
    const hum = [
      { n: s.root - 12, d: -5, type: 'sawtooth' as const },
      { n: s.root - 12, d: 5, type: 'sawtooth' as const },
      { n: s.root - 5, d: 0, type: 'triangle' as const },
    ]
    for (const h of hum)
      note(s, {
        freq: hz(h.n),
        at: s.t0,
        dur,
        level: 0.5,
        type: h.type,
        detune: h.d,
        hold: true,
        dest: lp,
      })
    if (['dark', 'tense', 'minor'].includes(s.music.mood))
      note(s, {
        freq: hz(s.root + 25),
        at: s.t0 + 1,
        dur: dur - 1,
        level: 0.025,
        attack: 2,
        hold: true,
      })
  },
  ostinato(s) {
    const lp = lowpass(s, 320, 2600, s.silence)
    lp.connect(bedGain(s, 1, 0.3))
    const [, c1 = 3, c2 = 7] = s.chord
    const figure = [0, 0, 12, 0, c2, 0, 12, c1]
    grid(s.t0 + 0.2, s.silence - 0.05, s.beat / 2, (at, i) =>
      note(s, {
        freq: hz(s.root - 12 + figure[i % figure.length]!),
        at,
        dur: s.beat / 2,
        level: 0.7,
        type: 'sawtooth',
        dest: lp,
      }),
    )
  },
  arp(s) {
    const lp = lowpass(s, 900, 3200, s.silence)
    lp.connect(bedGain(s, 1, 0.8))
    const up = [...s.chord, ...s.chord.map((n) => n + 12)]
    const notes = [...up, ...up.slice(1, -1).reverse()]
    const every = s.beat / 4 < 0.12 ? s.beat / 2 : s.beat / 4
    grid(s.t0 + 0.3, s.silence - 0.05, every, (at, i) =>
      note(s, {
        freq: hz(s.root + 12 + notes[i % notes.length]!),
        at,
        dur: 0.22,
        level: 0.4,
        type: 'square',
        dest: lp,
      }),
    )
  },
  keys(s) {
    const lp = lowpass(s, 2400)
    lp.connect(bedGain(s, 1, 0.2))
    grid(s.t0 + 0.2, s.silence - 0.3, s.beat * 2, (at) => {
      for (const interval of s.chord) {
        const freq = hz(s.root + 12 + interval)
        note(s, { freq, at, dur: s.beat * 2.2, level: 0.45, type: 'triangle', dest: lp })
        note(s, { freq: freq * 2, at, dur: s.beat, level: 0.12, dest: lp })
      }
    })
  },
}

const BEATS: Record<string, (s: Score) => void> = {
  thump(s) {
    const accel = s.silence - s.beat * 2
    grid(s.t0 + 0.4, accel, s.beat, (at) => drum(s, at, 0.55 * s.pulse, 120, 42, 0.3))
    grid(accel, s.silence - 0.05, s.beat / 4, (at) => drum(s, at, 0.35 * s.pulse, 120, 42, 0.3))
  },
  taiko(s) {
    const pattern = [
      [0, 1],
      [2, 0.6],
      [3.5, 0.5],
      [4, 0.9],
      [5.5, 0.45],
      [6, 0.7],
      [7, 0.6],
    ] as const
    const accel = s.silence - s.beat * 2
    grid(s.t0 + 0.3, accel, s.beat * 8, (bar) => {
      for (const [at, level] of pattern) {
        const t = bar + at * s.beat
        if (t >= accel) return
        drum(s, t, level * 0.8 * s.pulse, 95, 48, 0.5)
        noise(s, t, 0.12, level * 0.3 * s.pulse, 'lowpass', 900, 31)
      }
    })
    grid(accel, s.silence - 0.05, s.beat / 4, (at, i) => {
      drum(s, at, (0.3 + i * 0.05) * s.pulse, 95, 48, 0.35)
    })
  },
  heartbeat(s) {
    const fast = s.silence - 1.6
    const beat = (at: number) => {
      drum(s, at, 0.7 * s.pulse, 75, 38, 0.22)
      drum(s, at + 0.17, 0.45 * s.pulse, 70, 36, 0.22)
    }
    const slow = Math.max(0.75, s.beat)
    grid(s.t0 + 0.5, fast, slow, beat)
    grid(fast, s.silence - 0.25, slow / 2, beat)
  },
  tick(s) {
    const accel = s.silence - s.beat * 2
    const click = (at: number, i: number) =>
      noise(s, at, 0.03, 0.9, 'bandpass', i % 2 ? 2600 : 3600, 7 + (i % 2))
    grid(s.t0 + 0.3, accel, s.beat, click)
    grid(accel, s.silence - 0.05, s.beat / 4, click)
    grid(s.t0 + 0.3, accel, s.beat * 4, (at) => drum(s, at, 0.3 * s.pulse, 90, 40, 0.4))
  },
  bounce(s) {
    const end = s.silence - s.beat
    grid(s.t0 + 0.3, end, s.beat, (at, i) => {
      if (i % 2) noise(s, at, 0.12, 0.5 * s.pulse, 'bandpass', 1500, 13)
      else drum(s, at, 0.8 * s.pulse, 150, 50, 0.25)
      noise(s, at + s.beat / 2, 0.03, 0.08, 'highpass', 8000, 17)
    })
    grid(end, s.silence - 0.05, s.beat / 4, (at) => noise(s, at, 0.1, 0.25, 'bandpass', 1500, 13))
  },
  none() {},
}

type LeadNote = (s: Score, freq: number, at: number, dur: number) => void

const LEADS: Record<string, LeadNote> = {
  bell(s, freq, at) {
    note(s, { freq, at, dur: 1.8, level: 0.33, attack: 0.002 })
    note(s, { freq: freq * 2.76, at, dur: 0.6, level: 0.12, attack: 0.002 })
  },
  piano(s, freq, at) {
    note(s, { freq, at, dur: 1.3, level: 0.36, type: 'triangle', attack: 0.003 })
    note(s, { freq: freq * 2, at, dur: 0.5, level: 0.06, attack: 0.003 })
  },
  synth(s, freq, at, dur) {
    const lp = lowpass(s, 2400)
    lp.connect(s.out)
    for (const detune of [-7, 7])
      note(s, {
        freq,
        at,
        dur,
        level: 0.1,
        type: 'sawtooth',
        attack: 0.02,
        hold: true,
        detune,
        dest: lp,
      })
  },
  strings(s, freq, at, dur) {
    const lp = lowpass(s, 1700)
    lp.connect(s.out)
    const vibrato = s.ac.createOscillator()
    const depth = s.ac.createGain()
    vibrato.frequency.value = 5.5
    depth.gain.value = 6
    vibrato.connect(depth)
    vibrato.start(at)
    vibrato.stop(at + dur + 0.3)
    for (const detune of [-10, 0, 10]) {
      const osc = note(s, {
        freq,
        at,
        dur: dur + 0.25,
        level: 0.07,
        type: 'sawtooth',
        attack: 0.18,
        hold: true,
        detune,
        dest: lp,
      })
      depth.connect(osc.detune)
    }
  },
}

function playLead(s: Score) {
  const play = LEADS[s.music.lead] ?? LEADS.synth!
  const motif = s.music.motif?.length ? s.music.motif : [0, 2, 4]
  const first = s.t0 + 1.8
  const room = s.silence - 0.3 - first
  const len = Math.max(0.2, Math.min(Math.max(0.35, s.beat), room / (motif.length + 0.5)))
  const phrase = (start: number, octave: number) =>
    motif.forEach((n, i) => {
      const last = i === motif.length - 1
      play(
        s,
        hz(s.root + 12 + octave + step(s.scale, n)),
        start + i * len,
        len * (last ? 1.5 : 0.95),
      )
    })
  phrase(first, 12)
  const second = s.silence - 0.3 - len * (motif.length + 0.5)
  if (second >= first + len * (motif.length + 1)) phrase(second, 24)
}

const RISERS: Record<string, (s: Score, from: number) => void> = {
  noise(s, from) {
    const src = s.ac.createBufferSource()
    src.buffer = noiseBuffer(s.ac, s.silence - from + 0.1, s.root * 7919 + s.music.bpm)
    const bp = s.ac.createBiquadFilter()
    bp.type = 'bandpass'
    bp.Q.value = 1.5
    bp.frequency.setValueAtTime(300, from)
    bp.frequency.exponentialRampToValueAtTime(5000, s.silence)
    const g = s.ac.createGain()
    g.gain.setValueAtTime(0.0001, from)
    g.gain.exponentialRampToValueAtTime(0.4, s.silence - 0.02)
    g.gain.linearRampToValueAtTime(0, s.silence)
    src.connect(bp).connect(g).connect(s.out)
    src.start(from)
    src.stop(s.silence + 0.05)
  },
  tone(s, from) {
    const g = s.ac.createGain()
    g.gain.setValueAtTime(0.0001, from)
    g.gain.exponentialRampToValueAtTime(0.2, s.silence - 0.02)
    g.gain.linearRampToValueAtTime(0, s.silence)
    const lp = s.ac.createBiquadFilter()
    lp.type = 'lowpass'
    lp.frequency.setValueAtTime(600, from)
    lp.frequency.exponentialRampToValueAtTime(6000, s.silence)
    lp.connect(g).connect(s.out)
    for (const [interval, detune] of [
      [0, -6],
      [7, 6],
    ] as const) {
      const osc = s.ac.createOscillator()
      osc.type = 'sawtooth'
      osc.detune.value = detune
      osc.frequency.setValueAtTime(hz(s.root + interval), from)
      osc.frequency.exponentialRampToValueAtTime(hz(s.root + 36 + interval), s.silence)
      osc.connect(lp)
      osc.start(from)
      osc.stop(s.silence + 0.02)
    }
  },
  roll(s, from) {
    let every = s.beat / 2
    for (let t = from; t < s.silence - 0.02; t += every) {
      const progress = (t - from) / (s.silence - from)
      noise(s, t, 0.07, 0.12 + progress * 0.8, 'bandpass', 1900, 23)
      every = Math.max(0.035, every * 0.86)
    }
  },
}

function subDrop(s: Score, level: number, from: number, to: number, dur: number) {
  const osc = note(s, { freq: from, at: s.hit, dur, level, attack: 0.002 })
  osc.frequency.setValueAtTime(from, s.hit)
  osc.frequency.exponentialRampToValueAtTime(to, s.hit + dur * 0.8)
}

const HITS: Record<string, (s: Score) => void> = {
  braam(s) {
    const lp = s.ac.createBiquadFilter()
    lp.type = 'lowpass'
    lp.frequency.setValueAtTime(2600, s.hit)
    lp.frequency.exponentialRampToValueAtTime(160, s.hit + 2.4)
    lp.connect(s.out)
    for (const interval of s.chord)
      for (const detune of [-12, 0, 12])
        note(s, {
          freq: hz(s.root - 12 + interval),
          at: s.hit,
          dur: s.end - s.hit,
          level: 0.16,
          type: 'sawtooth',
          detune,
          attack: 0.01,
          dest: lp,
        })
    subDrop(s, 0.65, 90, 28, 2)
    noise(s, s.hit, 0.5, 0.5, 'highpass', 200, s.root * 104729 + 17)
  },
  stab(s) {
    const lp = s.ac.createBiquadFilter()
    lp.type = 'lowpass'
    lp.frequency.setValueAtTime(4500, s.hit)
    lp.frequency.exponentialRampToValueAtTime(700, s.hit + 1)
    lp.connect(s.out)
    for (const octave of [0, 12])
      for (const interval of s.chord)
        for (const detune of [-8, 8])
          note(s, {
            freq: hz(s.root + octave + interval),
            at: s.hit,
            dur: 1.1,
            level: 0.16,
            type: 'sawtooth',
            detune,
            attack: 0.006,
            dest: lp,
          })
    subDrop(s, 0.7, 110, 55, 1.2)
    noise(s, s.hit, 0.25, 0.35, 'bandpass', 2500, 41)
  },
  gong(s) {
    const base = hz(s.root - 12)
    ;[1, 1.48, 1.98, 2.44, 2.9, 3.6, 4.4].forEach((ratio, i) => {
      const osc = note(s, {
        freq: base * ratio,
        at: s.hit,
        dur: (s.end - s.hit) * (1 - i * 0.08),
        level: 0.45 / (i + 1),
        attack: 0.003,
      })
      osc.frequency.setValueAtTime(base * ratio, s.hit)
      osc.frequency.exponentialRampToValueAtTime(base * ratio * 0.985, s.end)
    })
    subDrop(s, 0.5, 70, 40, 1.5)
    noise(s, s.hit, 0.8, 0.2, 'lowpass', 3000, 43)
  },
  boom(s) {
    subDrop(s, 1, 75, 22, 2.6)
    noise(s, s.hit, 1.4, 0.6, 'lowpass', 420, 47)
    for (const n of [s.root - 24, s.root - 23])
      note(s, {
        freq: hz(n),
        at: s.hit,
        dur: s.end - s.hit,
        level: 0.09,
        type: 'sawtooth',
        attack: 0.4,
      })
  },
}

export function scheduleMusic(
  ac: AudioContext,
  music: Music,
  duration: number,
  voice: VoiceSpan[] = [],
): number {
  const t0 = ac.currentTime + 0.08
  const hit = t0 + music.hitAt

  const master = ac.createGain()
  master.gain.value = 0.7
  const comp = ac.createDynamicsCompressor()
  comp.threshold.value = -18
  comp.ratio.value = 4
  comp.attack.value = 0.003
  comp.release.value = 0.2
  const out = ac.createGain()
  out.gain.value = 0.9
  master.connect(comp).connect(out).connect(ac.destination)

  voice.forEach(({ from, to }, i) => {
    const low = i === 0 ? 0.3 : 0.5
    master.gain.setValueAtTime(0.7, t0 + Math.max(0, from - 0.15))
    master.gain.linearRampToValueAtTime(low, t0 + from)
    master.gain.setValueAtTime(low, t0 + to)
    master.gain.linearRampToValueAtTime(0.7, t0 + to + 0.3)
  })

  const s: Score = {
    ac,
    out: master,
    music,
    t0,
    silence: hit - 0.18,
    hit,
    end: t0 + duration + 1.5,
    root: music.rootNote,
    chord: CHORDS[music.mood] ?? CHORDS.minor!,
    scale: SCALES[music.mood] ?? SCALES.minor!,
    beat: 60 / music.bpm,
    pulse: PULSE[music.mood] ?? 1,
  }
  ;(BEDS[music.bed] ?? BEDS.pad!)(s)
  ;(BEATS[music.beat] ?? BEATS.thump!)(s)
  playLead(s)
  ;(RISERS[music.riser] ?? RISERS.noise!)(s, Math.max(t0, s.silence - 1.8))
  ;(HITS[music.hit] ?? HITS.braam!)(s)
  return t0
}

export function scheduleVoice(ac: AudioContext, buffer: AudioBuffer, t0: number) {
  const source = ac.createBufferSource()
  source.buffer = buffer

  const lows = ac.createBiquadFilter()
  lows.type = 'lowshelf'
  lows.frequency.value = 220
  lows.gain.value = 6
  const presence = ac.createBiquadFilter()
  presence.type = 'peaking'
  presence.frequency.value = 3000
  presence.Q.value = 0.9
  presence.gain.value = 3
  const comp = ac.createDynamicsCompressor()
  comp.threshold.value = -24
  comp.ratio.value = 4
  const out = ac.createGain()
  out.gain.value = 1.1
  source.connect(lows).connect(presence).connect(comp).connect(out).connect(ac.destination)

  const impulse = noiseBuffer(ac, 1.2, 4242)
  const data = impulse.getChannelData(0)
  for (let i = 0; i < data.length; i++) data[i]! *= (1 - i / data.length) ** 3 * 0.5
  const echo = ac.createConvolver()
  echo.buffer = impulse
  const wet = ac.createGain()
  wet.gain.value = 0.18
  comp.connect(echo).connect(wet).connect(ac.destination)

  source.start(t0)
}
