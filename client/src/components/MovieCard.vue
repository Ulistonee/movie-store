<script setup lang="ts">
import { useIntersectionObserver } from '@vueuse/core'
import { ref, useTemplateRef } from 'vue'
import type { Movie } from '@/api'
import MovieFeedback from './MovieFeedback.vue'
import TrailerPlayer from './TrailerPlayer.vue'

defineProps<{ movie: Movie }>()

const open = ref(false)

const frame = useTemplateRef<HTMLElement>('frame')
const nearScreen = ref(false)
useIntersectionObserver(frame, ([entry]) => (nearScreen.value = entry?.isIntersecting ?? false), {
  rootMargin: '600px 0px',
})
</script>

<template>
  <article class="group">
    <div
      ref="frame"
      class="aspect-video overflow-hidden rounded-xl bg-zinc-900 ring-1 ring-white/5 transition duration-300 group-hover:-translate-y-1 group-hover:shadow-2xl group-hover:shadow-black/60 group-hover:ring-white/20"
    >
      <TrailerPlayer v-if="nearScreen" :trailer="movie.trailer" :title="movie.title" />
    </div>

    <div class="mt-3 px-1">
      <div class="flex items-baseline justify-between gap-3">
        <h3 class="truncate font-semibold" :title="movie.title">{{ movie.title }}</h3>
        <span class="shrink-0 text-xs text-zinc-500 tabular-nums">#{{ movie.index }}</span>
      </div>
      <p class="mt-1 text-xs text-zinc-400">
        <span class="tabular-nums">{{ movie.year }}</span> · {{ movie.genre.name }}
      </p>
      <p class="mt-1 truncate text-xs text-zinc-500" :title="movie.actors.join(', ')">
        {{ movie.actors.join(', ') }}
      </p>

      <button
        class="mt-3 inline-flex items-center gap-1.5 rounded-full bg-white/5 px-3 py-1 text-xs text-zinc-300 ring-1 ring-white/10 transition hover:bg-white/10 hover:text-white"
        :aria-expanded="open"
        @click="open = !open"
      >
        ♥ Likes &amp; reviews
        <span class="transition-transform" :class="{ 'rotate-180': open }">▾</span>
      </button>
      <MovieFeedback v-if="open" :movie="movie" class="mt-3" />
    </div>
  </article>
</template>
