<script setup lang="ts">
import { computed, reactive, ref, watch } from 'vue'
import type { CrystalProject } from '../../content/types'

// Card rules (design canvas, "Cards" artboard):
//  · no screenshots  → no picture block, the card is shorter;
//  · one phone shot  → a 116px phone frame on the left, text beside it;
//  · several phones  → a row of phones that scrolls past three;
//  · otherwise       → one big 16:9 frame (blurred fill) plus thumbnails and a counter.
// `compact` (phone carousel): the picture always on top, no thumbnails, two points.
const props = defineProps<{
  compact?: boolean
  project: CrystalProject
  index: number
  total: number
  sourceLink: string
  hint: string
  screensLabel: string
}>()
const emit = defineEmits<{ open: [image: number] }>()

const ratios = reactive<Record<string, number>>({})
watch(
  () => props.project.images,
  (urls) => {
    for (const url of urls) {
      if (ratios[url]) continue
      const im = new Image()
      im.onload = () => (ratios[url] = im.naturalWidth / im.naturalHeight)
      im.src = url
    }
  },
  { immediate: true },
)
const vertical = (url: string) => (ratios[url] ?? 1.6) < 1
const images = computed(() => props.project.images)
const mode = computed(() => {
  if (!images.value.length) return 'none'
  if (props.compact) return 'wide'
  if (images.value.every(vertical)) return images.value.length === 1 ? 'phone' : 'phones'
  return 'wide'
})

const cur = ref(0)
watch(() => props.project, () => (cur.value = 0))

const sub = computed(() => props.project.summary ?? (props.project.title !== props.project.name ? props.project.title : undefined))
const counter = (n: number) => String(n).padStart(2, '0')
const bullets = computed(() => (props.compact ? props.project.bullets.slice(0, 2) : props.project.bullets))
const chips = computed(() => (props.compact ? props.project.stack.slice(0, 4) : props.project.stack))
</script>

<template>
  <article class="glass pcard" :class="{ compact }">
    <!-- several screenshots, at least one landscape: big frame + thumbnails -->
    <template v-if="mode === 'wide'">
      <button class="mm" :aria-label="`${project.name} ${cur + 1}`" @click="emit('open', cur)">
        <img class="bg" :src="images[cur]" alt="" />
        <img class="fg" :src="images[cur]" :alt="`${project.name} ${cur + 1}`" />
        <span class="exp" aria-hidden="true">⤢</span>
        <span v-if="images.length > 1" class="cnt mono">{{ cur + 1 }} / {{ images.length }}</span>
      </button>
      <div v-if="images.length > 1 && !compact" class="trow">
        <button
          v-for="(src, k) in images"
          :key="src"
          class="tt"
          :class="{ on: k === cur, v: vertical(src) }"
          :aria-label="`${project.name} ${k + 1}`"
          :aria-pressed="k === cur"
          @click="cur = k"
        >
          <img class="bg" :src="src" alt="" /><img class="fg" :src="src" alt="" />
        </button>
      </div>
    </template>

    <!-- several phone screenshots: a row of phones -->
    <template v-else-if="mode === 'phones'">
      <div class="prow">
        <button v-for="(src, k) in images" :key="src" class="ph" :aria-label="`${project.name} ${k + 1}`" @click="emit('open', k)">
          <img :src="src" alt="" />
        </button>
      </div>
      <div class="mono sm caps">{{ images.length }} {{ screensLabel }}</div>
    </template>

    <div class="body" :class="{ side: mode === 'phone' }">
      <!-- one phone screenshot: phone on the left, text beside it -->
      <button v-if="mode === 'phone'" class="ph ph-side" :aria-label="project.name" @click="emit('open', 0)">
        <img :src="images[0]" alt="" />
      </button>
      <div class="text">
        <div class="lbl">{{ project.kicker }} · {{ counter(index + 1) }} / {{ counter(total) }}</div>
        <h3 class="ct">{{ project.name }}</h3>
        <div v-if="sub" class="sm">{{ sub }}</div>
        <ul v-if="bullets.length" class="bl">
          <li v-for="b in bullets" :key="b">{{ b }}</li>
        </ul>
      </div>
    </div>

    <div v-if="chips.length" class="chips">
      <span v-for="t in chips" :key="t" class="chip mono">{{ t }}</span>
    </div>
    <div class="cfoot">
      <a v-if="project.github" class="more" :href="project.github" target="_blank" rel="noopener noreferrer">{{ sourceLink }}</a>
      <span v-else></span>
      <span v-if="!compact" class="sm hint">{{ hint }}</span>
    </div>
  </article>
</template>

<style scoped>
.glass {
  background: rgba(24,16,26,.58); backdrop-filter: blur(18px) saturate(1.15); -webkit-backdrop-filter: blur(18px) saturate(1.15);
  border: 1px solid rgba(242,201,214,.16); box-shadow: 0 24px 60px rgba(0,0,0,.45), inset 0 1px 0 rgba(255,255,255,.06);
}
.pcard { box-sizing: border-box; border-radius: 22px; padding: 22px 24px 16px; color: #F4EAF0; }
.mono { font-family: 'JetBrains Mono', monospace; }
.lbl { font: 500 10.5px 'JetBrains Mono', monospace; letter-spacing: .18em; color: #E2C29E; text-transform: uppercase; }
.ct { margin: 8px 0 0; font-weight: 400; font-size: 24px; letter-spacing: -.02em; line-height: 1.15; }
.sm { margin-top: 4px; font-size: 13px; color: #B9A9B5; line-height: 1.45; }
.caps { margin-top: 8px; font-size: 10px; letter-spacing: .14em; text-transform: uppercase; }
.bl { margin: 12px 0 0; padding: 0; list-style: none; color: #DCCFD8; font-size: 14px; line-height: 1.45; }
.bl li { position: relative; padding-left: 16px; margin-top: 6px; }
.bl li::before { content: ''; position: absolute; left: 0; top: .62em; width: 5px; height: 5px; border-radius: 50%; background: #F2C9D6; box-shadow: 0 0 8px rgba(242,201,214,.7); }
.chips { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 16px; }
.chip { font-size: 10.5px; padding: 5px 9px; border-radius: 999px; border: 1px solid rgba(242,201,214,.18); color: #CBBFC8; background: rgba(255,236,246,.03); }
.cfoot { display: flex; justify-content: space-between; align-items: center; gap: 12px; margin-top: 16px; padding-top: 12px; border-top: 1px solid rgba(242,201,214,.10); }
.more { font-size: 13px; color: #F2C9D6; text-decoration: none; }
.more:hover { text-decoration: underline; }
.hint { margin: 0; font-size: 12px; color: #8E7F8A; }

button { font: inherit; color: inherit; cursor: zoom-in; }
/* big 16:9 frame: the picture whole, the spare room filled with a blurred copy */
.mm { position: relative; display: block; width: 100%; aspect-ratio: 16 / 9; padding: 0; border-radius: 14px; overflow: hidden; background: #120c14; border: 1px solid rgba(242,201,214,.18); margin-bottom: 4px; }
.mm .bg, .tt .bg { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; filter: blur(16px) brightness(.45); transform: scale(1.2); }
.mm .fg, .tt .fg { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: contain; }
.exp { position: absolute; right: 8px; top: 8px; width: 28px; height: 28px; border-radius: 8px; background: rgba(9,6,11,.55); color: #F4EAF0; font-size: 14px; display: flex; align-items: center; justify-content: center; backdrop-filter: blur(6px); }
.cnt { position: absolute; right: 8px; bottom: 8px; font-size: 10px; padding: 3px 7px; border-radius: 999px; background: rgba(9,6,11,.6); color: #DCCFD8; }
.trow { display: flex; gap: 6px; margin-top: 8px; overflow-x: auto; scrollbar-width: none; }
.tt { position: relative; flex: none; width: 56px; height: 36px; padding: 0; border-radius: 7px; overflow: hidden; border: 1px solid rgba(242,201,214,.18); opacity: .6; background: #120c14; cursor: pointer; transition: opacity .2s; }
.tt.v { width: 22px; }
.tt:hover { opacity: .85; }
.tt.on { opacity: 1; box-shadow: 0 0 0 2px rgba(242,201,214,.7); }

/* phones */
.ph { flex: none; box-sizing: border-box; padding: 4px; border-radius: 18px; background: #120c14; border: 1.5px solid rgba(242,201,214,.28); box-shadow: 0 10px 30px rgba(0,0,0,.4); }
.ph img { display: block; width: 100%; height: auto; border-radius: 14px; }
.prow { display: flex; gap: 10px; overflow-x: auto; scrollbar-width: none; }
.prow .ph { width: calc((100% - 20px) / 3); }
.pcard > .body:not(:first-child) { margin-top: 16px; }
.body.side { display: flex; gap: 18px; align-items: flex-start; }
.ph-side { width: 116px; }
.text { flex: 1; min-width: 0; }
.body.side .bl { font-size: 13px; }
.pcard.compact { padding: 16px 16px 12px; border-radius: 20px; }
.pcard.compact .ct { font-size: 22px; }
.pcard.compact .cfoot { margin-top: 12px; }
/* short screens: a wider, lower picture frame and slightly smaller points keep the card on screen */
@media (max-height: 820px) {
  .mm { aspect-ratio: 21 / 9; }
  .bl { font-size: 13.5px; }
  .bl li { margin-top: 4px; }
  .ph-side { width: 100px; }
}
</style>
