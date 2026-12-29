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
  <div class="mx-auto max-w-6xl px-6 pt-6 pb-12">
    <p
      v-if="error"
      class="mb-4 rounded-xl bg-red-500/10 px-4 py-3 text-red-300 ring-1 ring-red-500/20"
    >
      {{ error }}
    </p>

    <div class="overflow-hidden rounded-2xl bg-white/[0.02] ring-1 ring-white/10">
      <table
        class="w-full table-fixed text-left text-sm transition-opacity"
        :class="{ 'opacity-50': loading }"
      >
        <thead
          class="border-b border-white/10 bg-white/[0.03] text-[11px] font-semibold tracking-wider text-zinc-400 uppercase"
        >
          <tr>
            <th class="w-16 py-3 pl-5">#</th>
            <th class="px-3 py-3">Title</th>
            <th class="px-3 py-3">Actors</th>
            <th class="w-20 px-3 py-3">Year</th>
            <th class="w-40 py-3 pr-5">Genre</th>
          </tr>
        </thead>
        <tbody>
          <template v-for="m in movies" :key="m.index">
            <tr
              class="cursor-pointer border-b border-white/5 transition-colors hover:bg-white/[0.04]"
              :class="{ 'bg-white/[0.05]': expanded === m.index }"
              @click="toggle(m.index)"
            >
              <td class="py-3 pl-5 text-zinc-500 tabular-nums">{{ m.index }}</td>
              <td class="px-3 py-3 font-semibold">{{ m.title }}</td>
              <td class="truncate px-3 py-3 text-zinc-400" :title="m.actors.join(', ')">
                {{ m.actors.join(', ') }}
              </td>
              <td class="px-3 py-3 text-zinc-300 tabular-nums">{{ m.year }}</td>
              <td class="py-3 pr-5">
                <span class="rounded-full bg-white/10 px-2.5 py-0.5 text-xs">{{
                  m.genre.name
                }}</span>
              </td>
            </tr>
            <tr v-if="expanded === m.index" class="border-b border-white/5 bg-white/[0.03]">
              <td colspan="5" class="p-6">
                <MovieDetails :movie="m" />
              </td>
            </tr>
          </template>
        </tbody>
      </table>
    </div>

    <nav class="mt-8 flex items-center justify-center gap-4">
      <button class="pager" :disabled="store.page === 1" @click="goTo(store.page - 1)">
        ← Prev
      </button>
      <span class="text-sm text-zinc-400"
        >Page <span class="font-semibold text-zinc-100 tabular-nums">{{ store.page }}</span></span
      >
      <button class="pager" @click="goTo(store.page + 1)">Next →</button>
    </nav>
  </div>
</template>

<style scoped>
@reference "../assets/main.css";

.pager {
  @apply rounded-full bg-white/5 px-4 py-1.5 text-sm ring-1 ring-white/10 transition hover:bg-white/10 disabled:opacity-40 disabled:hover:bg-white/5;
}
</style>
