<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { fetchLocales, type Locale } from '@/api'
import { randomSeed, useParamsStore, type View } from '@/stores/params'

const store = useParamsStore()
const locales = ref<Locale[]>([])
const localesFailed = ref(false)

async function loadLocales() {
  localesFailed.value = false
  try {
    locales.value = await fetchLocales()
  } catch {
    localesFailed.value = true
  }
}

onMounted(loadLocales)

const clamp = (v: number) => (Number.isFinite(v) ? Math.min(10, Math.max(0, v)) : 0)

function onReviews(e: Event) {
  const input = e.target as HTMLInputElement
  if (input.value === '') return
  store.reviews = clamp(input.valueAsNumber)
}

const views: { id: View; label: string }[] = [
  { id: 'gallery', label: 'Gallery' },
  { id: 'table', label: 'Table' },
]
</script>

<template>
  <div class="sticky top-3 z-20 px-4 sm:px-6">
    <div
      class="mx-auto flex max-w-6xl flex-wrap items-center gap-x-6 gap-y-3 rounded-2xl border border-white/10 bg-zinc-900/55 px-5 py-3 shadow-2xl shadow-black/50 backdrop-blur-xl backdrop-saturate-150"
    >
      <label class="flex items-center gap-2">
        <span class="label">Language</span>
        <select v-if="!localesFailed" v-model="store.locale" class="field">
          <option v-for="l in locales" :key="l.code" :value="l.code">{{ l.name }}</option>
        </select>
        <button
          v-else
          class="btn text-sm text-red-300"
          title="Languages did not load"
          @click="loadLocales"
        >
          Retry
        </button>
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
        <input
          v-model.number="store.likes"
          type="range"
          min="0"
          max="10"
          step="0.1"
          class="w-28 accent-amber-400"
        />
        <span class="w-8 font-mono text-sm text-zinc-200 tabular-nums">{{
          store.likes.toFixed(1)
        }}</span>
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

      <div class="ml-auto flex rounded-full bg-white/5 p-1 ring-1 ring-white/10">
        <button
          v-for="v in views"
          :key="v.id"
          class="rounded-full px-4 py-1 text-sm transition"
          :class="
            store.view === v.id
              ? 'bg-amber-400 font-semibold text-zinc-950 shadow-md shadow-amber-500/30'
              : 'text-zinc-300 hover:text-white'
          "
          @click="store.view = v.id"
        >
          {{ v.label }}
        </button>
      </div>
    </div>
  </div>
</template>

<style scoped>
@reference "../assets/main.css";

.label {
  @apply text-[11px] font-semibold tracking-wider text-zinc-400 uppercase;
}
.field {
  @apply rounded-lg border border-white/10 bg-white/5 px-2.5 py-1.5 text-sm transition hover:border-white/20 focus:outline-2 focus:outline-amber-400;
}
.field option {
  @apply bg-zinc-900;
}
.btn {
  @apply rounded-lg border border-white/10 bg-white/5 px-2 py-1 transition hover:bg-white/10;
}
</style>
