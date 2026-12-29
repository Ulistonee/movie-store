import { useInfiniteScroll, watchDebounced } from '@vueuse/core'
import { ref, shallowRef } from 'vue'
import { fetchMovies, type Movie } from '@/api'
import { useParamsStore } from '@/stores/params'

export function useGallery() {
  const store = useParamsStore()
  const movies = shallowRef<Movie[]>([])
  const loading = ref(false)
  const error = ref<string | null>(null)
  const generation = ref(0)
  let nextPage = 1
  let controller: AbortController | null = null

  async function loadNext() {
    if (!store.seedValid || loading.value) return
    const current = (controller = new AbortController())
    loading.value = true
    error.value = null
    try {
      const page = await fetchMovies(
        {
          locale: store.locale,
          seed: store.seed,
          likes: store.likes,
          reviews: store.reviews,
          page: nextPage,
        },
        current.signal,
      )
      if (current.signal.aborted) return
      movies.value = [...movies.value, ...page]
      nextPage++
    } catch (e) {
      if (current.signal.aborted) return
      error.value = e instanceof Error ? e.message : String(e)
    } finally {
      if (controller === current) loading.value = false
    }
  }

  function reset() {
    controller?.abort()
    controller = null
    loading.value = false
    error.value = null
    movies.value = []
    nextPage = 1
    generation.value++
    window.scrollTo({ top: 0 })
    return loadNext()
  }

  watchDebounced(
    () => [store.locale, store.seed, store.likes, store.reviews],
    () => {
      store.page = 1
      reset()
    },
    { debounce: 300 },
  )

  useInfiniteScroll(window, loadNext, {
    distance: 600,
    canLoadMore: () => store.seedValid && !error.value,
  })

  reset()

  return { movies, loading, error, generation, loadNext }
}
