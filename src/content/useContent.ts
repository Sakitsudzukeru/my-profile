import { computed, ref, watchEffect } from 'vue'
import { LOCALES, type Locale } from './types'
import { buildContent } from './build'

const STORAGE_KEY = 'site-locale'

function detectInitialLocale(): Locale {
  const stored = localStorage.getItem(STORAGE_KEY)
  return LOCALES.find((l) => l === stored) ?? LOCALES[0] // English unless the visitor picked another language
}

const locale = ref<Locale>(detectInitialLocale())
const content = computed(() => buildContent(locale.value))
watchEffect(() => (document.documentElement.lang = locale.value))

function setLocale(next: Locale) {
  locale.value = next
  localStorage.setItem(STORAGE_KEY, next)
}

export function useContent() {
  return { locale, content, setLocale }
}
