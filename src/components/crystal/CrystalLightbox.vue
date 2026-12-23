<script setup lang="ts">
import { onBeforeUnmount, onMounted } from 'vue'

const props = defineProps<{ images: string[]; index: number; title: string }>()
const emit = defineEmits<{ close: []; 'update:index': [value: number] }>()

const step = (d: number) => emit('update:index', (props.index + d + props.images.length) % props.images.length)

function onKey(e: KeyboardEvent) {
  if (e.key === 'Escape') emit('close')
  if (e.key === 'ArrowRight') step(1)
  if (e.key === 'ArrowLeft') step(-1)
}
onMounted(() => {
  window.addEventListener('keydown', onKey)
  document.body.style.overflow = 'hidden'
})
onBeforeUnmount(() => {
  window.removeEventListener('keydown', onKey)
  document.body.style.overflow = ''
})
</script>

<template>
  <Teleport to="body">
    <div class="lb" role="dialog" aria-modal="true" :aria-label="title" @click.self="emit('close')">
      <button class="lb-btn lb-close" aria-label="Close" @click="emit('close')">×</button>
      <button v-if="images.length > 1" class="lb-btn lb-prev" aria-label="Previous" @click="step(-1)">←</button>
      <img :src="images[index]" :alt="`${title} ${index + 1}`" />
      <button v-if="images.length > 1" class="lb-btn lb-next" aria-label="Next" @click="step(1)">→</button>
      <div class="lb-count">{{ title }} · {{ index + 1 }} / {{ images.length }}</div>
    </div>
  </Teleport>
</template>

<style scoped>
.lb {
  position: fixed; inset: 0; z-index: 200; display: flex; align-items: center; justify-content: center;
  padding: 64px 72px; background: rgba(13,9,15,.92); backdrop-filter: blur(8px); -webkit-backdrop-filter: blur(8px);
}
.lb img { max-width: 100%; max-height: 100%; border-radius: 14px; box-shadow: 0 30px 80px -20px rgba(0,0,0,.8); }
.lb-btn {
  position: absolute; width: 46px; height: 46px; border-radius: 50%; border: 1px solid rgba(242,201,214,.3);
  background: rgba(255,236,246,.05); color: #F4EAF0; font-size: 20px; cursor: pointer;
}
.lb-btn:hover { background: rgba(255,236,246,.12); }
.lb-close { top: 16px; right: 16px; font-size: 26px; }
.lb-prev { left: 14px; top: 50%; transform: translateY(-50%); }
.lb-next { right: 14px; top: 50%; transform: translateY(-50%); }
.lb-count { position: absolute; bottom: 20px; left: 0; right: 0; text-align: center; font: 500 12px 'JetBrains Mono', monospace; color: #B9A9B5; }
@media (max-width: 640px) { .lb { padding: 64px 12px; } .lb-prev, .lb-next { top: auto; bottom: 10px; transform: none; } }
</style>
