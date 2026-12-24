<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useContent } from '../../content/useContent'
import { LOCALES } from '../../content/types'
import { useCrystalMode } from './mode'

const { content, locale, setLocale } = useContent()
const c = computed(() => content.value.crystal)
const m = computed(() => c.value.mobile)
const shortCv = computed(() => content.value.cvLinks.find((l) => l.kind === 'short'))
const fullCv = computed(() => content.value.cvLinks.find((l) => l.kind === 'full'))
const { lite } = useCrystalMode()

// Over the 3D scene the header floats; once the page scrolls past it, it gets a solid backdrop.
const solid = ref(false)
// The section on screen: the last one whose top has passed 40% of the viewport.
const current = ref('about')
function onScroll() {
  const world = document.querySelector('.cw')
  solid.value = lite.value ? window.scrollY > 24 : !!world && world.getBoundingClientRect().bottom < 120
  const line = window.innerHeight * 0.4
  for (const sec of document.querySelectorAll<HTMLElement>('[data-sec]')) {
    if (sec.getBoundingClientRect().top <= line) current.value = sec.id
  }
}
const nav = computed(() => [
  { id: 'experience', label: c.value.nav.experience },
  { id: 'skills', label: c.value.nav.skills },
  { id: 'projects', label: c.value.nav.projects },
  { id: 'contact', label: c.value.nav.contact },
])
const socials = computed(() => [
  { label: 'GitHub', href: c.value.links.github },
  { label: 'LinkedIn', href: c.value.links.linkedin },
  { label: 'Instagram', href: c.value.links.instagram },
])

// phone menu (burger): CV, language, effects and links
const menuOpen = ref(false)
watch(menuOpen, (open) => (document.body.style.overflow = open ? 'hidden' : ''))
function onKey(e: KeyboardEvent) {
  if (e.key === 'Escape') menuOpen.value = false
}

onMounted(() => {
  onScroll()
  window.addEventListener('scroll', onScroll, { passive: true })
  window.addEventListener('keydown', onKey)
})
onBeforeUnmount(() => {
  window.removeEventListener('scroll', onScroll)
  window.removeEventListener('keydown', onKey)
  document.body.style.overflow = ''
})
</script>

<template>
  <header class="hdr" :class="{ solid, lite }">
    <a href="#" data-top class="logo" aria-label="Top">E<span>.</span></a>

    <template v-if="!lite">
      <nav class="nav">
        <a
          v-for="(n, i) in nav"
          :key="n.id"
          :href="`#${n.id}`"
          :data-go="i + 1"
          :class="{ active: current === n.id }"
          :aria-current="current === n.id ? 'location' : undefined"
        >{{ n.label }}</a>
      </nav>
      <div class="tools">
        <a v-if="shortCv" class="mono pill cv" :href="shortCv.href" :download="shortCv.download">{{ shortCv.label }}</a>
        <div class="mono pill langs">
          <button
            v-for="l in LOCALES"
            :key="l"
            class="lang"
            :aria-pressed="locale === l"
            @click="setLocale(l)"
          >{{ l.toUpperCase() }}</button>
        </div>
        <button data-fx class="mono pill fx" aria-pressed="true" :aria-label="c.effects" :title="c.effects">
          <span class="track"><span data-knob class="knob"></span></span>FX
        </button>
      </div>
    </template>

    <button
      v-else
      class="burger"
      :aria-expanded="menuOpen"
      aria-controls="site-menu"
      :aria-label="menuOpen ? m.close : m.menu"
      @click="menuOpen = !menuOpen"
    >
      <span v-if="menuOpen" class="x" aria-hidden="true">✕</span>
      <template v-else><i class="bar"></i><i class="bar"></i></template>
    </button>
  </header>

  <!-- phone menu: sections, CV, language, effects, links;
       kept in the page (v-show) so the 3D scene finds its effects switch on start -->
  <div v-if="lite" v-show="menuOpen" id="site-menu" class="menu" role="dialog" aria-modal="true" :aria-label="m.menu">
    <nav class="mlinks">
      <a
        v-for="(n, i) in nav"
        :key="n.id"
        :href="`#${n.id}`"
        class="mlink"
        :class="{ on: current === n.id }"
        :aria-current="current === n.id ? 'location' : undefined"
        @click="menuOpen = false"
      ><span class="mono">{{ String(i + 1).padStart(2, '0') }}</span>{{ n.label }}</a>
    </nav>
    <div class="mrow">
      <a v-if="fullCv" class="btnp" :href="fullCv.href" :download="fullCv.download">{{ fullCv.label }}</a>
      <a v-if="shortCv" class="btno" :href="shortCv.href" :download="shortCv.download">{{ shortCv.label }}</a>
    </div>
    <div class="mono mlbl">{{ m.language }}</div>
    <div class="seg" role="group" :aria-label="m.language">
      <button v-for="l in LOCALES" :key="l" :aria-pressed="locale === l" @click="setLocale(l)">{{ l.toUpperCase() }}</button>
    </div>
    <div class="mfx">
      <span class="mono mlbl">{{ m.effects }}</span>
      <button data-fx class="mono pill fx" aria-pressed="true" :aria-label="m.effects">
        <span class="track"><span data-knob class="knob"></span></span>FX
      </button>
    </div>
    <div class="msocial">
      <a v-for="s in socials" :key="s.label" :href="s.href" target="_blank" rel="noopener noreferrer">{{ s.label }} ↗</a>
    </div>
  </div>

</template>

<style scoped>
.hdr {
  position: fixed; left: 0; right: 0; top: 0; z-index: 2; padding: 28px 56px;
  display: flex; align-items: center; justify-content: space-between; gap: 16px;
  transition: background .4s, padding .4s, backdrop-filter .4s;
}
.hdr.solid {
  padding-top: 14px; padding-bottom: 30px;
  background: linear-gradient(180deg, rgba(13,9,15,.86) 55%, rgba(13,9,15,0));
  backdrop-filter: blur(14px); -webkit-backdrop-filter: blur(14px);
  /* the bar (and its blur) fades out at the bottom: no hard line under the header */
  -webkit-mask-image: linear-gradient(180deg, #000 72%, transparent); mask-image: linear-gradient(180deg, #000 72%, transparent);
}
.mono { font-family: 'JetBrains Mono', monospace; }
.logo { text-decoration: none; color: #F4EAF0; font-weight: 200; font-size: 40px; letter-spacing: -0.04em; line-height: 1; }
.logo span { color: #D48FA8; }
.nav { display: flex; gap: 4px; font-size: 15px; }
.nav a { padding: 12px 16px; text-decoration: none; color: #DCCFD8; border-radius: 999px; transition: color .25s, background .25s; }
.nav a:hover { color: #F4EAF0; background: rgba(242,201,214,.08); }
.nav a.active { color: #1A1219; background: linear-gradient(120deg, #F2C9D6, #D48FA8 70%); box-shadow: 0 6px 24px -10px rgba(212,143,168,.9); }
.tools { display: flex; align-items: center; gap: 10px; }
.pill {
  display: inline-flex; align-items: center; min-height: 46px; padding: 0 6px; border-radius: 999px;
  border: 1px solid rgba(242,201,214,.3); background: rgba(255,236,246,.04); font-size: 12px; color: #DCCFD8;
}
.cv { padding: 0 16px; text-decoration: none; transition: background .25s; }
.cv:hover { background: rgba(255,236,246,.1); color: #F4EAF0; }
.lang {
  min-width: 40px; min-height: 36px; padding: 0 8px; border: 0; border-radius: 999px; background: transparent;
  color: #8E7F8A; font: inherit; letter-spacing: .08em; cursor: pointer; transition: color .25s, background .25s;
}
.lang:hover { color: #F4EAF0; }
.lang[aria-pressed="true"] { color: #F4EAF0; background: rgba(242,201,214,.14); }
.fx { gap: 10px; padding: 0 16px; font-weight: 500; cursor: pointer; }
.track { position: relative; width: 32px; height: 16px; border-radius: 999px; background: rgba(242,201,214,.25); }
.knob {
  position: absolute; top: 2px; left: 18px; width: 12px; height: 12px; border-radius: 50%;
  background: #F2C9D6; box-shadow: 0 0 10px #D48FA8; transition: left .3s;
}
@media (max-width: 1100px) { .nav a { padding: 12px 10px; } }

/* ---------- phone ---------- */
.hdr.lite { padding: 14px 16px; z-index: 6; }
.hdr.lite.solid { -webkit-mask-image: none; mask-image: none; padding: 10px 16px 18px; background: linear-gradient(180deg, rgba(9,6,11,.92) 60%, transparent); backdrop-filter: blur(10px); -webkit-backdrop-filter: blur(10px); border-bottom: 0; }
.hdr.lite .logo { font-size: 30px; }
.burger {
  width: 44px; height: 44px; border-radius: 999px; border: 1px solid rgba(242,201,214,.28); background: rgba(255,236,246,.05);
  display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 5px; cursor: pointer; color: #F4EAF0;
}
.bar { display: block; width: 16px; height: 1.5px; background: #DCCFD8; border-radius: 1px; }
.x { font-size: 16px; line-height: 1; }

.menu {
  position: fixed; inset: 0; z-index: 5; overflow-y: auto; padding: 84px 20px 120px;
  background: #09060B; /* fully opaque: at .97 the bright page text still showed through */
  display: flex; flex-direction: column; gap: 18px; color: #F4EAF0;
}
.mlinks { display: flex; flex-direction: column; }
.mlink {
  display: flex; align-items: baseline; gap: 14px; padding: 14px 0; border-bottom: 1px solid rgba(242,201,214,.1);
  font-weight: 200; font-size: clamp(28px, 9vw, 34px); letter-spacing: -.03em; color: #DCCFD8; text-decoration: none;
}
.mlink.on { color: #F4EAF0; }
.mlink .mono { font-size: 11px; color: #8E7F8A; }
.mlink.on .mono { color: #F2C9D6; }
.mrow { display: flex; flex-wrap: wrap; gap: 10px; margin-top: 6px; }
.btnp, .btno {
  display: inline-flex; align-items: center; justify-content: center; min-height: 48px; padding: 0 20px; border-radius: 999px;
  font: 500 14px 'Inter Tight', sans-serif; text-decoration: none;
}
.btnp { background: #F2C9D6; color: #1A111C; }
.btno { border: 1px solid rgba(242,201,214,.3); color: #F4EAF0; }
.mlbl { font-size: 10.5px; letter-spacing: .18em; color: #E2C29E; text-transform: uppercase; }
.seg { display: flex; gap: 4px; padding: 4px; border-radius: 999px; border: 1px solid rgba(242,201,214,.16); background: rgba(255,236,246,.03); }
.seg button {
  flex: 1; min-height: 40px; border: 0; border-radius: 999px; background: transparent; color: #9E8F9B;
  font: 500 12.5px 'JetBrains Mono', monospace; letter-spacing: .08em; cursor: pointer;
}
.seg button[aria-pressed="true"] { background: #F2C9D6; color: #1A111C; }
.mfx { display: flex; align-items: center; justify-content: space-between; gap: 12px; }
.msocial { display: flex; flex-wrap: wrap; gap: 18px; font-size: 14px; }
.msocial a { color: #F2C9D6; text-decoration: none; min-height: 44px; display: inline-flex; align-items: center; }

</style>
