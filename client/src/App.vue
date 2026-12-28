<script setup lang="ts">
import MovieTable from '@/components/MovieTable.vue'
import ParamsToolbar from '@/components/ParamsToolbar.vue'
import { useParamsStore } from '@/stores/params'

const store = useParamsStore()
</script>

<template>
  <div class="min-h-screen bg-zinc-950 text-zinc-100">
    <ParamsToolbar />
    <MovieTable v-if="store.view === 'table'" />
    <p v-else class="py-20 text-center text-zinc-500">Gallery is coming soon.</p>
  </div>
</template>
