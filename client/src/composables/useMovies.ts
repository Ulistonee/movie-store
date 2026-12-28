import { watchDebounced } from '@vueuse/core'
import { ref, shallowRef, watch } from 'vue'
import { fetchMovies, type Movie } from '@/api'
import { useParamsStore } from '@/stores/params'

export function useMovies() {
  const store = useParamsStore()
  const movies = shallowRef<Movie[]>([])
  const loading = ref(false)
  const error = ref<string | null>(null)
  let controller: AbortController | null = null

  async function load() {
    if (!store.seedValid) return
    controller?.abort()
    const current = (controller = new AbortController())
    loading.value = true
    error.value = null
    try {
      movies.value = await fetchMovies(
        {
          locale: store.locale,
          seed: store.seed,
          likes: store.likes,
          reviews: store.reviews,
          page: store.page,
        },
        current.signal,
      )
    } catch (e) {
      if (current.signal.aborted) return
      error.value = e instanceof Error ? e.message : String(e)
    } finally {
      if (controller === current) loading.value = false
    }
  }

  // Any parameter change resets to page 1. If the page actually changes,
  // the page watcher below loads; otherwise load here. One request either way.
  watchDebounced(
    () => [store.locale, store.seed, store.likes, store.reviews],
    () => {
      if (store.page !== 1) store.page = 1
      else load()
    },
    { debounce: 300 },
  )
  watch(() => store.page, load)

  load()

  return { movies, loading, error }
}
