<script setup lang="ts">
// Falling snow over the whole page (winter only — see content/season.ts).
// A single fixed canvas, ignores clicks, pauses in background tabs,
// and stays off for visitors who asked for reduced motion.
import { onBeforeUnmount, onMounted, ref } from 'vue'

interface Flake {
  x: number
  y: number
  r: number
  speed: number
  sway: number
  phase: number
  alpha: number
}

const canvas = ref<HTMLCanvasElement | null>(null)
let ctx: CanvasRenderingContext2D | null = null
let flakes: Flake[] = []
let width = 0
let height = 0
let frame = 0
let lastTime = 0

const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches

function makeFlake(anywhere: boolean): Flake {
  const r = 0.8 + Math.random() * 2.4
  return {
    x: Math.random() * width,
    y: anywhere ? Math.random() * height : -r * 2,
    r,
    speed: 18 + r * 14 + Math.random() * 12, // bigger flakes are "closer" and fall faster
    sway: 8 + Math.random() * 18,
    phase: Math.random() * Math.PI * 2,
    alpha: 0.35 + Math.random() * 0.5,
  }
}

function resize() {
  const el = canvas.value
  if (!el) return
  const dpr = Math.min(window.devicePixelRatio || 1, 2)
  width = window.innerWidth
  height = window.innerHeight
  el.width = Math.round(width * dpr)
  el.height = Math.round(height * dpr)
  ctx = el.getContext('2d')
  ctx?.setTransform(dpr, 0, 0, dpr, 0, 0)

  const target = Math.round(Math.min(140, Math.max(40, width / 11)))
  while (flakes.length < target) flakes.push(makeFlake(true))
  flakes.length = target
}

function tick(time: number) {
  const dt = Math.min((time - lastTime) / 1000, 0.05)
  lastTime = time
  if (ctx) {
    ctx.clearRect(0, 0, width, height)
    ctx.fillStyle = '#fff'
    for (let i = 0; i < flakes.length; i++) {
      const f = flakes[i]
      f.y += f.speed * dt
      f.phase += dt * 0.9
      const x = f.x + Math.sin(f.phase) * f.sway
      if (f.y - f.r > height) flakes[i] = makeFlake(false)
      ctx.globalAlpha = f.alpha
      ctx.beginPath()
      ctx.arc(x, f.y, f.r, 0, Math.PI * 2)
      ctx.fill()
    }
    ctx.globalAlpha = 1
  }
  frame = requestAnimationFrame(tick)
}

function start() {
  if (frame) return
  lastTime = performance.now()
  frame = requestAnimationFrame(tick)
}

function stop() {
  cancelAnimationFrame(frame)
  frame = 0
}

function onVisibility() {
  if (document.hidden) stop()
  else start()
}

onMounted(() => {
  if (reducedMotion) return
  resize()
  window.addEventListener('resize', resize)
  document.addEventListener('visibilitychange', onVisibility)
  start()
})

onBeforeUnmount(() => {
  stop()
  window.removeEventListener('resize', resize)
  document.removeEventListener('visibilitychange', onVisibility)
})
</script>

<template>
  <canvas v-if="!reducedMotion" ref="canvas" class="snow" aria-hidden="true" />
</template>

<style scoped>
.snow {
  position: fixed;
  inset: 0;
  width: 100vw;
  height: 100vh;
  pointer-events: none;
  z-index: 60; /* above the sticky nav (50), below the gallery lightbox (200) */
}
</style>
