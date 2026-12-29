<script setup lang="ts">
import { ref } from 'vue'
import type { Movie } from '@/api'
import MovieFeedback from './MovieFeedback.vue'
import TrailerPlayer from './TrailerPlayer.vue'

defineProps<{ movie: Movie }>()

const open = ref(false)
</script>

<template>
  <section
    class="grid items-center gap-8 py-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-12"
  >
    <div class="order-2 lg:order-1">
      <p class="text-xs font-semibold tracking-[0.25em] text-amber-400 uppercase">
        Featured · #{{ movie.index }}
      </p>
      <h2
        class="mt-3 text-4xl leading-tight font-extrabold tracking-tight text-balance lg:text-5xl"
      >
        {{ movie.title }}
      </h2>
      <p class="mt-4 flex flex-wrap items-center gap-2 text-sm text-zinc-300">
        <span class="tabular-nums">{{ movie.year }}</span>
        <span class="text-zinc-600">•</span>
        <span class="rounded-full bg-white/10 px-2.5 py-0.5 text-xs">{{ movie.genre.name }}</span>
      </p>
      <p class="mt-4 text-zinc-400">
        <span class="text-zinc-500">Starring</span> {{ movie.actors.join(', ') }}
      </p>
      <button class="pill mt-6" :aria-expanded="open" @click="open = !open">
        ♥ Likes &amp; reviews
        <span class="transition-transform" :class="{ 'rotate-180': open }">▾</span>
      </button>
      <MovieFeedback v-if="open" :movie="movie" class="mt-4" />
    </div>

    <div
      class="order-1 overflow-hidden rounded-2xl shadow-2xl ring-1 shadow-amber-500/10 ring-white/10 lg:order-2"
    >
      <TrailerPlayer :trailer="movie.trailer" :title="movie.title" />
    </div>
  </section>
</template>

<style scoped>
@reference "../assets/main.css";

.pill {
  @apply inline-flex items-center gap-2 rounded-full bg-white/10 px-4 py-2 text-sm font-medium ring-1 ring-white/10 transition hover:bg-white/15;
}
</style>
