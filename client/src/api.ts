export interface Locale {
  code: string
  name: string
}

export interface Genre {
  id: string
  name: string
}

export interface Review {
  author: string
  text: string
}

export interface Scene {
  kind: 'clip' | 'card'
  duration: number
  clip?: string
  start: number
  speed: number
  zoomFrom: number
  zoomTo: number
  grade?: string
  transition?: string
  text?: string
  animation?: string
}

export interface Music {
  bpm: number
  rootNote: number
  mood: string
  hitAt: number
  bed: string
  beat: string
  lead: string
  motif?: number[]
  riser: string
  hit: string
}

export interface Voiceover {
  line: string
  lineAt: number
  titleAt: number
  url?: string
}

export interface Trailer {
  scenes: Scene[]
  music: Music
  font: string
  voice?: Voiceover
}

export interface Movie {
  index: number
  title: string
  actors: string[]
  year: number
  genre: Genre
  likes: number
  reviews: Review[]
  trailer: Trailer
}

export interface MovieQuery {
  locale: string
  seed: string
  likes: number
  reviews: number
  page: number
}

interface ProblemDetails {
  title?: string
  errors?: Record<string, string[]>
}

async function errorMessage(res: Response): Promise<string> {
  try {
    const problem = (await res.json()) as ProblemDetails
    const messages = Object.values(problem.errors ?? {}).flat()
    if (messages.length) return messages.join(' ')
    if (problem.title) return problem.title
  } catch {}
  return `The server answered ${res.status} ${res.statusText}.`
}

async function getJson<T>(url: string, signal?: AbortSignal): Promise<T> {
  let res: Response
  try {
    res = await fetch(url, { signal })
  } catch (e) {
    if (signal?.aborted) throw e
    throw new Error('The server is not reachable. Check the connection and try again.')
  }
  if (!res.ok) throw new Error(await errorMessage(res))
  return res.json() as Promise<T>
}

export const fetchLocales = () => getJson<Locale[]>('/api/locales')

export function fetchMovies(q: MovieQuery, signal: AbortSignal) {
  const params = new URLSearchParams({
    locale: q.locale,
    seed: q.seed,
    likes: String(q.likes),
    reviews: String(q.reviews),
    page: String(q.page),
  })
  return getJson<Movie[]>(`/api/movies?${params}`, signal)
}
