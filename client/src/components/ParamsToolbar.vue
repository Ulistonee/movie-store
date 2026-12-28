<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { fetchLocales, type Locale } from '@/api'
import { randomSeed, useParamsStore, type View } from '@/stores/params'

const store = useParamsStore()
const locales = ref<Locale[]>([])

onMounted(async () => {
  locales.value = await fetchLocales()
})

const clamp = (v: number) => (Number.isFinite(v) ? Math.min(10, Math.max(0, v)) : 0)

function onReviews(e: Event) {
  const input = e.target as HTMLInputElement
  if (input.value === '') return
  store.reviews = clamp(input.valueAsNumber)
}

const views: { id: View; label: string }[] = [
  { id: 'table', label: 'Table' },
  { id: 'gallery', label: 'Gallery' },
]
</script>

<template>
  <div
    class="sticky top-0 z-10 flex flex-wrap items-center gap-x-5 gap-y-3 border-b border-zinc-800 bg-zinc-950/90 px-6 py-3 backdrop-blur"
  >
    <label class="flex items-center gap-2">
      <span class="label">Language</span>
      <select v-model="store.locale" class="field">
        <option v-for="l in locales" :key="l.code" :value="l.code">{{ l.name }}</option>
      </select>
    </label>

    <label class="flex items-center gap-2">
      <span class="label">Seed</span>
      <input
        v-model.trim="store.seed"
        inputmode="numeric"
        class="field w-48 font-mono"
        :class="{ 'border-red-500! focus:outline-red-500!': !store.seedValid }"
        :title="store.seedValid ? '' : 'Digits only, up to 18446744073709551615'"
      />
      <button class="btn" title="Random seed" @click="store.seed = randomSeed()">🎲</button>
    </label>

    <label class="flex items-center gap-2">
      <span class="label">Likes</span>
      <input v-model.number="store.likes" type="range" min="0" max="10" step="0.1" class="w-28 accent-amber-400" />
      <span class="w-8 font-mono text-sm tabular-nums">{{ store.likes.toFixed(1) }}</span>
    </label>

    <label class="flex items-center gap-2">
      <span class="label">Reviews</span>
      <input
        :value="store.reviews"
        type="number"
        min="0"
        max="10"
        step="0.1"
        class="field w-20"
        @input="onReviews"
      />
    </label>

    <div class="ml-auto flex overflow-hidden rounded-md border border-zinc-700">
      <button
        v-for="v in views"
        :key="v.id"
        class="px-3 py-1.5 text-sm transition-colors"
        :class="store.view === v.id ? 'bg-amber-400 font-semibold text-zinc-950' : 'hover:bg-zinc-800'"
        @click="store.view = v.id"
      >
        {{ v.label }}
      </button>
    </div>
  </div>
</template>

<style scoped>
@reference "../assets/main.css";

.label {
  @apply text-xs font-medium tracking-wide text-zinc-400 uppercase;
}
.field {
  @apply rounded-md border border-zinc-700 bg-zinc-900 px-2 py-1.5 text-sm focus:outline-2 focus:outline-amber-400;
}
.btn {
  @apply rounded-md border border-zinc-700 px-2 py-1 hover:bg-zinc-800;
}
</style>
