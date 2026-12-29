<script setup lang="ts">
import MovieGallery from '@/components/MovieGallery.vue'
import MovieTable from '@/components/MovieTable.vue'
import ParamsToolbar from '@/components/ParamsToolbar.vue'
import { useParamsStore } from '@/stores/params'

const store = useParamsStore()
</script>

<template>
  <div class="min-h-screen bg-zinc-950 text-zinc-100">
    <ParamsToolbar />
    <MovieTable v-if="store.view === 'table'" />
    <MovieGallery v-else />
  </div>
</template>
