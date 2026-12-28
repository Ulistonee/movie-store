<script setup lang="ts">
// Placeholder for the trailer: replaced by the real player in stage 4.
defineProps<{ title: string }>()
</script>

<template>
  <div
    class="relative flex aspect-video w-full items-center justify-center overflow-hidden rounded-lg bg-gradient-to-br from-zinc-800 via-zinc-900 to-black"
  >
    <h3 class="px-6 text-center text-2xl font-black tracking-widest text-white uppercase drop-shadow-lg">
      {{ title }}
    </h3>
    <button
      disabled
      class="absolute bottom-3 left-3 flex size-10 items-center justify-center rounded-full bg-white/15 text-white"
      title="Trailer coming soon"
    >
      ▶
    </button>
  </div>
</template>
