<script setup lang="ts">
import type { Movie } from '@/api'

defineProps<{ movie: Movie }>()

const initials = (name: string) =>
  name
    .split(' ')
    .map((w) => w[0])
    .slice(0, 2)
    .join('')
</script>

<template>
  <div class="space-y-3">
    <p
      class="inline-flex items-center gap-1.5 rounded-full bg-rose-500/10 px-3 py-1 text-sm text-rose-300 ring-1 ring-rose-500/20"
    >
      <span>♥</span>
      <span class="font-semibold tabular-nums">{{ movie.likes }}</span>
      <span class="text-rose-300/70">{{ movie.likes === 1 ? 'like' : 'likes' }}</span>
    </p>
    <ul v-if="movie.reviews.length" class="space-y-2">
      <li
        v-for="(r, i) in movie.reviews"
        :key="i"
        class="rounded-xl bg-white/[0.03] p-3 ring-1 ring-white/5"
      >
        <p class="flex items-center gap-2 text-sm font-semibold">
          <span
            class="flex size-7 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-amber-400/30 to-rose-500/30 text-[11px] text-zinc-100"
          >
            {{ initials(r.author) }}
          </span>
          {{ r.author }}
        </p>
        <p class="mt-1.5 text-sm leading-relaxed text-zinc-300">{{ r.text }}</p>
      </li>
    </ul>
    <p v-else class="text-sm text-zinc-500">No reviews yet.</p>
  </div>
</template>
