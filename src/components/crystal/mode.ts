import { readonly, ref } from 'vue'

/** Phones get the static layout: no WebGL, sections stacked, the cat as a still picture. */
const LITE_QUERY = '(max-width: 900px)'

const lite = ref(typeof window !== 'undefined' && window.matchMedia(LITE_QUERY).matches)

export function useCrystalMode() {
  return { lite: readonly(lite), setLite: (value: boolean) => (lite.value = value) }
}

export const crystalAsset = (id: string) => `${import.meta.env.BASE_URL}crystal/${id}.jpg`
