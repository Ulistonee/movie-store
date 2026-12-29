<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, useTemplateRef } from 'vue'
import type { Trailer } from '@/api'
import { TrailerEngine } from '@/trailer/engine'

const props = defineProps<{ trailer: Trailer; title: string }>()

const canvas = useTemplateRef<HTMLCanvasElement>('canvas')
const errorText = ref('')
const state = ref<'loading' | 'ready' | 'playing' | 'error'>('loading')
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

function toggle() {
  if (!engine) return
  if (state.value === 'ready') {
    state.value = 'playing'
    engine.play(() => (state.value = 'ready'))
  } else if (state.value === 'playing') {
    engine.stop()
  }
}
</script>

<template>
  <div
    class="group relative aspect-video w-full cursor-pointer overflow-hidden rounded-lg bg-black"
    @click.stop="toggle"
  >
    <canvas ref="canvas" class="block size-full" :aria-label="`Trailer: ${title}`" />
    <div
      v-if="state === 'loading'"
      class="absolute inset-0 flex items-center justify-center bg-zinc-900 text-sm text-zinc-400"
    >
      <span class="size-8 animate-spin rounded-full border-2 border-zinc-600 border-t-amber-400" />
    </div>
    <p v-else-if="state === 'error'" class="absolute inset-0 flex items-center justify-center text-sm text-red-300">
      Trailer failed to load. {{ errorText }}
    </p>
    <button
      v-if="state === 'ready'"
      class="absolute bottom-4 left-4 flex size-12 items-center justify-center rounded-full bg-white/20 pl-1 text-xl text-white backdrop-blur transition group-hover:scale-110 group-hover:bg-amber-400 group-hover:text-zinc-950"
      aria-label="Play trailer"
    >
      ▶
    </button>
  </div>
</template>
