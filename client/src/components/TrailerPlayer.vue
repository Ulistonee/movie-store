<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, useTemplateRef } from 'vue'
import type { Trailer } from '@/api'
import { TrailerEngine } from '@/trailer/engine'

const props = defineProps<{ trailer: Trailer; title: string }>()

const canvas = useTemplateRef<HTMLCanvasElement>('canvas')
const errorText = ref('')
const state = ref<'loading' | 'ready' | 'starting' | 'playing' | 'error'>('loading')
let engine: TrailerEngine | null = null

onMounted(async () => {
  engine = new TrailerEngine(canvas.value!, props.trailer, props.title)
  try {
    await engine.load()
    state.value = 'ready'
  } catch (e) {
    errorText.value = e instanceof Error ? e.message : String(e)
    console.error('Trailer failed to load', e)
    state.value = 'error'
  }
})

onBeforeUnmount(() => engine?.dispose())

async function toggle() {
  if (!engine) return
  if (state.value === 'ready') {
    state.value = 'starting'
    await engine.play(() => (state.value = 'ready'))
    if (state.value === 'starting') state.value = 'playing'
  } else if (state.value === 'playing' || state.value === 'starting') {
    engine.stop()
  }
}
</script>

<template>
  <div
    class="group relative aspect-video w-full cursor-pointer overflow-hidden bg-black"
    @click.stop="toggle"
  >
    <canvas ref="canvas" class="block size-full" :aria-label="`Trailer: ${title}`" />
    <div
      v-if="state === 'loading' || state === 'starting'"
      class="absolute inset-0 flex items-center justify-center text-sm text-zinc-400"
      :class="state === 'loading' ? 'bg-gradient-to-br from-zinc-900 to-zinc-800' : 'bg-black/40'"
    >
      <span class="size-7 animate-spin rounded-full border-2 border-white/10 border-t-amber-400" />
    </div>
    <p
      v-else-if="state === 'error'"
      class="absolute inset-0 flex items-center justify-center text-sm text-red-300"
    >
      Trailer failed to load. {{ errorText }}
    </p>
    <button
      v-if="state === 'ready'"
      class="absolute bottom-4 left-4 flex size-12 items-center justify-center rounded-full bg-white/15 pl-1 text-xl text-white ring-1 ring-white/25 backdrop-blur-md transition group-hover:scale-110 group-hover:bg-amber-400 group-hover:text-zinc-950 group-hover:ring-amber-300"
      aria-label="Play trailer"
    >
      ▶
    </button>
  </div>
</template>
