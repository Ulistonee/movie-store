<script setup lang="ts">
import { computed } from 'vue'
import { useGallery } from '@/composables/useGallery'
import MovieCard from './MovieCard.vue'
import MovieHero from './MovieHero.vue'

const { movies, loading, error, generation, loadNext } = useGallery()

const featured = computed(() => movies.value[0])
const rest = computed(() => movies.value.slice(1))
</script>

<template>
  <div class="mx-auto max-w-6xl px-6 pt-4 pb-12">
    <MovieHero v-if="featured" :key="`${generation}-hero`" :movie="featured" />

    <h2 v-if="rest.length" class="mt-10 mb-5 text-lg font-semibold tracking-tight">All films</h2>
    <div class="grid gap-x-5 gap-y-8 sm:grid-cols-2 lg:grid-cols-3">
      <MovieCard v-for="m in rest" :key="`${generation}-${m.index}`" :movie="m" />
    </div>

    <div
      v-if="loading && !movies.length"
      class="mt-6 grid gap-x-5 gap-y-8 sm:grid-cols-2 lg:grid-cols-3"
    >
      <div v-for="i in 6" :key="i" class="animate-pulse">
        <div class="aspect-video rounded-xl bg-white/5" />
        <div class="mt-3 h-4 w-2/3 rounded bg-white/5" />
        <div class="mt-2 h-3 w-1/3 rounded bg-white/5" />
      </div>
    </div>

    <p
      v-if="error"
      class="mt-8 flex items-center justify-center gap-3 rounded-xl bg-red-500/10 px-4 py-3 text-red-300 ring-1 ring-red-500/20"
    >
      {{ error }}
      <button
        class="rounded-full bg-red-500/20 px-3 py-0.5 text-sm hover:bg-red-500/30"
        @click="loadNext"
      >
        Retry
      </button>
    </p>
    <div v-else-if="loading && movies.length" class="flex justify-center py-10">
      <span class="size-7 animate-spin rounded-full border-2 border-white/10 border-t-amber-400" />
    </div>
  </div>
</template>
