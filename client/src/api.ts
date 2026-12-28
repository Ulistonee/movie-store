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

export interface Movie {
  index: number
  title: string
  actors: string[]
  year: number
  genre: Genre
  likes: number
  reviews: Review[]
}

export interface MovieQuery {
  locale: string
  /** Kept as a string: a 64-bit seed does not fit into a JS number. */
  seed: string
  likes: number
  reviews: number
  page: number
}

async function getJson<T>(url: string, signal?: AbortSignal): Promise<T> {
  const res = await fetch(url, { signal })
  if (!res.ok) throw new Error(`Request failed: ${res.status} ${res.statusText}`)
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
