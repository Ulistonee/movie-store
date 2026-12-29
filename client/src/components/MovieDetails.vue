<script setup lang="ts">
import type { Movie } from '@/api'
import MovieFeedback from './MovieFeedback.vue'
import TrailerPlayer from './TrailerPlayer.vue'

defineProps<{ movie: Movie }>()
</script>

<template>
  <div class="grid gap-6 lg:grid-cols-[minmax(0,40rem)_1fr]">
    <TrailerPlayer :trailer="movie.trailer" :title="movie.title" />
    <MovieFeedback :movie="movie" />
  </div>
</template>
