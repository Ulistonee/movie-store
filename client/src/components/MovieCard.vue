<script setup lang="ts">
import { useIntersectionObserver } from '@vueuse/core'
import { ref, useTemplateRef } from 'vue'
import type { Movie } from '@/api'
import MovieFeedback from './MovieFeedback.vue'
import TrailerPlayer from './TrailerPlayer.vue'

defineProps<{ movie: Movie }>()

const open = ref(false)

// Each player preloads its clips. Only cards near the screen keep one,
// so a long scroll does not hold hundreds of videos in memory.
const frame = useTemplateRef<HTMLElement>('frame')
const nearScreen = ref(false)
useIntersectionObserver(frame, ([entry]) => (nearScreen.value = entry?.isIntersecting ?? false), {
  rootMargin: '600px 0px',
})
</script>

<template>
  <article class="flex flex-col overflow-hidden rounded-lg border border-zinc-800 bg-zinc-900">
    <div ref="frame" class="aspect-video bg-black">
      <TrailerPlayer v-if="nearScreen" :trailer="movie.trailer" :title="movie.title" />
    </div>

    <div class="flex flex-1 flex-col gap-2 p-4">
      <div class="flex items-baseline justify-between gap-3">
        <h3 class="leading-snug font-semibold">{{ movie.title }}</h3>
        <span class="shrink-0 font-mono text-xs text-zinc-500">#{{ movie.index }}</span>
      </div>
      <p class="text-xs text-zinc-400">{{ movie.year }} · {{ movie.genre.name }}</p>
      <p class="line-clamp-2 text-sm text-zinc-300" :title="movie.actors.join(', ')">
        {{ movie.actors.join(', ') }}
      </p>

      <button
        class="mt-auto flex items-center justify-between rounded-md border border-zinc-700 px-3 py-1.5 text-sm hover:bg-zinc-800"
        :aria-expanded="open"
        @click="open = !open"
      >
        Likes &amp; reviews
        <span class="text-zinc-500 transition-transform" :class="{ 'rotate-180': open }">▾</span>
      </button>
      <MovieFeedback v-if="open" :movie="movie" class="pt-2" />
    </div>
  </article>
</template>
