<script setup lang="ts">
import { ref, watch } from 'vue'
import { useMovies } from '@/composables/useMovies'
import { useParamsStore } from '@/stores/params'
import MovieDetails from './MovieDetails.vue'

const store = useParamsStore()
const { movies, loading, error } = useMovies()
const expanded = ref<number | null>(null)

watch(movies, () => (expanded.value = null))

const toggle = (index: number) => (expanded.value = expanded.value === index ? null : index)

function goTo(page: number) {
  store.page = page
  window.scrollTo({ top: 0 })
}
</script>

<template>
  <div class="mx-auto max-w-6xl px-6 py-6">
    <p v-if="error" class="mb-4 rounded-md bg-red-950 px-4 py-2 text-red-300">{{ error }}</p>

    <table class="w-full table-fixed text-left text-sm" :class="{ 'opacity-50': loading }">
      <thead class="border-b border-zinc-700 text-xs tracking-wide text-zinc-400 uppercase">
        <tr>
          <th class="w-16 py-2 pr-3">#</th>
          <th class="py-2 pr-3">Title</th>
          <th class="py-2 pr-3">Actors</th>
          <th class="w-20 py-2 pr-3">Year</th>
          <th class="w-36 py-2">Genre</th>
        </tr>
      </thead>
      <tbody>
        <template v-for="m in movies" :key="m.index">
          <tr
            class="cursor-pointer border-b border-zinc-800 transition-colors hover:bg-zinc-900"
            :class="{ 'bg-zinc-900': expanded === m.index }"
            @click="toggle(m.index)"
          >
            <td class="py-2.5 pr-3 font-mono text-zinc-500">{{ m.index }}</td>
            <td class="py-2.5 pr-3 font-semibold">{{ m.title }}</td>
            <td class="truncate py-2.5 pr-3 text-zinc-300" :title="m.actors.join(', ')">
              {{ m.actors.join(', ') }}
            </td>
            <td class="py-2.5 pr-3 tabular-nums">{{ m.year }}</td>
            <td class="py-2.5">{{ m.genre.name }}</td>
          </tr>
          <tr v-if="expanded === m.index" class="border-b border-zinc-800 bg-zinc-900/60">
            <td colspan="5" class="p-5">
              <MovieDetails :movie="m" />
            </td>
          </tr>
        </template>
      </tbody>
    </table>

    <nav class="mt-6 flex items-center justify-center gap-4">
      <button class="pager" :disabled="store.page === 1" @click="goTo(store.page - 1)">← Prev</button>
      <span class="font-mono text-sm">Page {{ store.page }}</span>
      <button class="pager" @click="goTo(store.page + 1)">Next →</button>
    </nav>
  </div>
</template>

<style scoped>
@reference "../assets/main.css";

.pager {
  @apply rounded-md border border-zinc-700 px-3 py-1.5 text-sm hover:bg-zinc-800 disabled:opacity-40 disabled:hover:bg-transparent;
}
</style>
