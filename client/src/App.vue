<script setup lang="ts">
import MovieGallery from '@/components/MovieGallery.vue'
import MovieTable from '@/components/MovieTable.vue'
import ParamsToolbar from '@/components/ParamsToolbar.vue'
import { useParamsStore } from '@/stores/params'

const store = useParamsStore()
</script>

<template>
  <div class="relative min-h-screen overflow-x-clip text-zinc-100 antialiased">
    <div
      aria-hidden="true"
      class="pointer-events-none absolute inset-x-0 top-0 h-[42rem] bg-[radial-gradient(60%_55%_at_50%_0%,rgba(245,158,11,0.16),transparent_70%)]"
    />

    <header class="relative mx-auto flex max-w-6xl items-center justify-between px-6 pt-7 pb-5">
      <h1 class="font-display text-3xl font-bold tracking-wide uppercase">
        Movie <span class="text-amber-400">Store</span>
      </h1>
      <p class="hidden text-sm text-zinc-400 sm:block">Films that never existed</p>
    </header>

    <ParamsToolbar />

    <main class="relative">
      <p
        v-if="!store.seedValid"
        class="mx-auto mt-6 max-w-6xl px-6 text-sm text-red-300"
        role="alert"
      >
        The seed must be a whole number from 0 to 18446744073709551615.
      </p>
      <MovieTable v-if="store.view === 'table'" />
      <MovieGallery v-else />
    </main>
  </div>
</template>
