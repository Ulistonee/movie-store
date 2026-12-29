<script setup lang="ts">
import type { Movie } from '@/api'
import TrailerPlayer from './TrailerPlayer.vue'

defineProps<{ movie: Movie }>()
</script>

<template>
  <div class="grid gap-6 lg:grid-cols-[minmax(0,40rem)_1fr]">
    <TrailerPlayer :trailer="movie.trailer" :title="movie.title" />
    <div class="space-y-4">
      <p class="text-lg">
        <span class="text-rose-500">❤</span>
        <span class="ml-2 font-semibold tabular-nums">{{ movie.likes }}</span>
      </p>
      <ul v-if="movie.reviews.length" class="space-y-3">
        <li v-for="(r, i) in movie.reviews" :key="i" class="border-l-2 border-zinc-700 pl-3">
          <p class="font-semibold">{{ r.author }}</p>
          <p class="text-sm text-zinc-300">{{ r.text }}</p>
        </li>
      </ul>
      <p v-else class="text-sm text-zinc-500">No reviews.</p>
    </div>
  </div>
</template>
