import { defineStore } from 'pinia'
import { computed, ref } from 'vue'

const MAX_SEED = 2n ** 64n - 1n

/** A random 48-bit seed. Randomness is fine here: it only picks the seed. */
export const randomSeed = () =>
  (crypto.getRandomValues(new BigUint64Array(1))[0]! >> 16n).toString()

export const isValidSeed = (value: string) => /^\d{1,20}$/.test(value) && BigInt(value) <= MAX_SEED

export type View = 'table' | 'gallery'

export const useParamsStore = defineStore('params', () => {
  const locale = ref('en-US')
  const seed = ref(randomSeed())
  const likes = ref(3)
  const reviews = ref(2)
  const view = ref<View>('table')
  const page = ref(1)

  const seedValid = computed(() => isValidSeed(seed.value))

  return { locale, seed, likes, reviews, view, page, seedValid }
})
