<script setup lang="ts">
import type { Movie } from '@/api'
import MovieFeedback from './MovieFeedback.vue'
import TrailerPlayer from './TrailerPlayer.vue'

defineProps<{ movie: Movie }>()
</script>

<template>
  <div class="grid gap-6 lg:grid-cols-[minmax(0,40rem)_1fr]">
    <div class="overflow-hidden rounded-xl ring-1 ring-white/10">
      <TrailerPlayer :trailer="movie.trailer" :title="movie.title" />
    </div>
    <MovieFeedback :movie="movie" />
  </div>
</template>
