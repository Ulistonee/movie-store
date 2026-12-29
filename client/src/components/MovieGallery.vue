<script setup lang="ts">
import { useGallery } from '@/composables/useGallery'
import MovieCard from './MovieCard.vue'

const { movies, loading, error, generation, loadNext } = useGallery()
</script>

<template>
  <div class="mx-auto max-w-6xl px-6 py-6">
    <div class="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
      <MovieCard v-for="m in movies" :key="`${generation}-${m.index}`" :movie="m" />
    </div>

    <p
      v-if="error"
      class="mt-6 flex items-center justify-center gap-3 rounded-md bg-red-950 px-4 py-2 text-red-300"
    >
      {{ error }}
      <button
        class="rounded-md border border-red-800 px-2 py-0.5 text-sm hover:bg-red-900"
        @click="loadNext"
      >
        Retry
      </button>
    </p>
    <div v-else-if="loading" class="flex justify-center py-8">
      <span class="size-8 animate-spin rounded-full border-2 border-zinc-600 border-t-amber-400" />
    </div>
  </div>
</template>
