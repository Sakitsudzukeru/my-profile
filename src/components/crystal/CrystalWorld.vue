<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useContent } from '../../content/useContent'
import { crystalAsset, useCrystalMode } from './mode'
import Lightbox from './CrystalLightbox.vue'
import ProjectCard from './ProjectCard.vue'
import type { CrystalController, CrystalProject } from '../../crystal/scene'

const { content, locale } = useContent()
const c = computed(() => content.value.crystal)
const { lite, setLite } = useCrystalMode()

const activeJob = ref(0)
const job = computed(() => c.value.experience.projects[activeJob.value])
// The main project has far more points than the others: show a few, the rest on request,
// so the card keeps one size from project to project.
const BULLETS = 4
const expanded = ref(false)
watch(activeJob, () => (expanded.value = false))
const shownBullets = computed(() => (expanded.value ? job.value.bullets : job.value.bullets.slice(0, BULLETS)))

const active = ref(0)
const project = computed(() => c.value.projects.items[active.value])

// ---- phone layout: less text on screen, the rest opens on tap ----
const m = computed(() => c.value.mobile)
const fullCv = computed(() => content.value.cvLinks.find((l) => l.kind === 'full'))
const shortCvLink = computed(() => content.value.cvLinks.find((l) => l.kind === 'short'))
// experience: one job project open at a time (the main one first), three points until "show all"
const openJob = ref(0)
const jobAll = ref(false)
watch(openJob, () => (jobAll.value = false))
const MOBILE_POINTS = 3
function jobPoints(i: number) {
  const p = c.value.experience.projects[i]
  if (jobAll.value) return p.bullets
  return i === 0 ? m.value.mainBullets : p.bullets.slice(0, MOBILE_POINTS)
}
const jobHasMore = (i: number) => i === 0 || c.value.experience.projects[i].bullets.length > MOBILE_POINTS
// skills: tabs with chips; "also" and design/marketing fold away
const SKILL_TABS = ['backend', 'frontend', 'data', 'devops'] as const
const skillTab = ref<(typeof SKILL_TABS)[number]>('backend')
const openSkill = ref<'also' | 'side' | null>(null)
// projects: a swipe carousel; the dot follows the card in view
const slide = ref(0)
function onCarousel(e: Event) {
  const el = e.target as HTMLElement
  const first = el.firstElementChild as HTMLElement | null
  if (!first) return
  slide.value = Math.round(el.scrollLeft / (first.offsetWidth + 12))
}
function openShot(i: number, k: number) {
  active.value = i
  lightbox.value = k
}

const skillsLeft = computed(() => c.value.skills.groups.slice(0, Math.ceil(c.value.skills.groups.length / 2)))
const skillsRight = computed(() => c.value.skills.groups.slice(Math.ceil(c.value.skills.groups.length / 2)))

const links = computed(() => [
  { label: 'GitHub', href: c.value.links.github },
  { label: 'LinkedIn', href: c.value.links.linkedin },
  { label: 'Instagram', href: c.value.links.instagram },
])

// In the thin display weight a lone capital I reads as a divider bar: give it a little more weight.
const words = (text: string) => text.split(/(\bI\b)/)

const catStill = crystalAsset('a49ba5715648d65a6781cd2009c4ad08')
// the loading ring shows the tail-swishing cat; its 15 frames (every second one) are fetched first, before the scene
// and any other cat frame
const introCat = crystalAsset('tl00')
if (typeof window !== 'undefined') for (let i = 2; i < 30; i += 2) new Image().src = crystalAsset('tl' + String(i).padStart(2, '0'))
const lightbox = ref<number | null>(null)

const root = ref<HTMLElement | null>(null)
let ctrl: CrystalController | null = null
let disposed = false
/** The 3D scene runs (desktop: the stage; phone: a backdrop behind the stacked content). */
const gl = ref(false)

const sceneProjects = (): CrystalProject[] =>
  c.value.projects.items.map((p) => ({ kicker: p.kicker, title: p.name, image: p.images[0], portrait: p.portrait, lines: p.stack }))

// Card text is drawn on a canvas, which does not trigger web-font loading by itself:
// fetch the glyphs (Cyrillic subsets too) before the cards are painted.
async function loadCardFonts(projects: CrystalProject[]) {
  const sample = projects
    .map((p) => [p.kicker, p.title, ...(p.lines ?? [])].join(' '))
    .join(' ')
  try {
    await Promise.all([
      document.fonts.load('500 24px "JetBrains Mono"', sample),
      document.fonts.load('400 52px "Inter Tight"', sample),
    ])
  } catch {
    // the cards fall back to system fonts
  }
}

function select(i: number) {
  const n = c.value.projects.items.length
  active.value = (i + n) % n
  ctrl?.setActive(active.value)
}

// ← → switch the project while the projects section is on screen
function onKey(e: KeyboardEvent) {
  if (lightbox.value !== null || (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight')) return
  const sec = document.getElementById('projects')?.getBoundingClientRect()
  if (!sec || sec.top > window.innerHeight * 0.5 || sec.bottom < window.innerHeight * 0.5) return
  if ((e.target as HTMLElement | null)?.closest?.('input, textarea')) return
  e.preventDefault()
  select(active.value + (e.key === 'ArrowRight' ? 1 : -1))
}

// phone: the stairs and the cat are a fixed backdrop. While text covers the band where the
// landing sits, the backdrop dims, so the cat never stands on top of a paragraph.
const covered = ref(false)
// until the scene has mounted (or failed), the phone also shows the loading ring, so it is there from the first paint
const pending = ref(true)
function onCover() {
  if (!lite.value || !gl.value) { covered.value = false; return }
  const h = window.innerHeight, top = h * 0.08, bottom = h * 0.36
  covered.value = [...document.querySelectorAll<HTMLElement>('.m-sec')].some((el) => {
    const r = el.getBoundingClientRect()
    return r.top < bottom && r.bottom > top
  })
}
watch([lite, gl], onCover)

onMounted(async () => {
  window.addEventListener('keydown', onKey)
  window.addEventListener('scroll', onCover, { passive: true })
  window.addEventListener('resize', onCover)
  if (!root.value) return
  const projects = sceneProjects()
  const [{ mountCrystalWorld }] = await Promise.all([import('../../crystal/scene'), loadCardFonts(projects)])
  if (disposed || !root.value) return
  ctrl = mountCrystalWorld(root.value, {
    projects,
    assetUrl: crystalAsset,
    intro: true,
    mobile: lite.value,
    onSelectProject: (i) => (active.value = i),
  })
  gl.value = !!ctrl
  pending.value = false
  if (!ctrl) setLite(true) // no WebGL: fall back to the static layout
})

watch(locale, async () => {
  if (!ctrl) return
  const projects = sceneProjects()
  await loadCardFonts(projects)
  ctrl?.setProjects(projects)
})

onBeforeUnmount(() => {
  window.removeEventListener('keydown', onKey)
  window.removeEventListener('scroll', onCover)
  window.removeEventListener('resize', onCover)
  disposed = true
  ctrl?.dispose()
})
</script>

<template>
  <div ref="root" class="cw" :class="{ lite, gl, covered, pending }">
    <div class="layer-gl" aria-hidden="true">
      <div data-stage class="stage"><canvas data-gl class="gl"></canvas></div>
    </div>

    <div class="layer-text">
      <!-- 0 · about -->
      <section id="about" class="sec sec-hero" data-sec>
        <div class="stick" data-in>
          <template v-if="!lite">
          <div class="scrim scrim-hero"></div>
          <div class="about">
            <p class="lbl">{{ c.role }}</p>
            <h1 class="hero-title">{{ c.firstName }}<br /><em>{{ c.lastName }}</em></h1>
            <p class="summary">{{ c.summary }}</p>
            <p class="mono location">{{ c.location }}</p>
            <p class="employment">{{ c.employment }}</p>
            <div class="link-row">
              <a v-for="l in links" :key="l.label" class="btn btn-o btn-s" :href="l.href" target="_blank" rel="noopener noreferrer">{{ l.label }} ↗</a>
              <a
                v-for="cv in content.cvLinks"
                :key="cv.kind"
                class="btn btn-s"
                :class="cv.kind === 'full' ? 'btn-p' : 'btn-o'"
                :href="cv.href"
                :download="cv.download"
              >{{ cv.label }}</a>
            </div>
          </div>
          <div class="hero-hint gl-only">
            <p class="hint">{{ c.catHint }}</p>
            <p class="mono scroll-hint">{{ c.scrollHint }}</p>
          </div>
          </template>
          <template v-else>
          <div class="m-hero">
            <img class="lite-cat" :src="catStill" alt="" />
            <span class="m-status mono"><i aria-hidden="true"></i>{{ m.status }}</span>
            <h1 class="m-name">{{ c.firstName }} <em>{{ c.lastName }}</em></h1>
            <p class="m-hrole mono">{{ m.role }}</p>
            <div class="m-hbtns">
              <a v-if="fullCv" class="m-btnp" :href="fullCv.href" :download="fullCv.download">{{ m.downloadCv }}</a>
              <a class="m-hlink" href="#contact">{{ m.contact }} →</a>
            </div>
          </div>
          </template>
        </div>
      </section>

      <!-- 1 · experience -->
      <section id="experience" class="sec sec-exp" data-sec>
        <div class="stick" data-in>
          <template v-if="!lite">
          <div class="scrim scrim-left"></div>
          <div class="scrim scrim-exp"></div>
          <div class="col exp-left">
            <p class="lbl">{{ c.experience.label }}</p>
            <h2 class="h2">{{ c.experience.titleBefore }} <em>{{ c.experience.titleEm }}</em></h2>
            <div>
              <div class="mono period">{{ c.experience.period }}</div>
              <div class="role">{{ c.experience.role }}</div>
              <div class="company">{{ c.experience.company }}</div>
            </div>
            <p class="desc">{{ c.experience.description }}</p>
            <div class="stats">
              <div v-for="s in c.experience.stats" :key="s.label">
                <div class="stat-num">{{ s.value }}</div>
                <div class="stat-label">{{ s.label }}</div>
              </div>
            </div>
            <div class="list">
              <button
                v-for="(p, i) in c.experience.projects"
                :key="p.title"
                class="pj"
                :aria-pressed="i === activeJob"
                @click="activeJob = i"
              ><span>{{ String(i + 1).padStart(2, '0') }}</span>{{ p.title }}</button>
            </div>
          </div>
          <div class="g card exp-card">
            <div class="mono kicker">{{ String(activeJob + 1).padStart(2, '0') }} / {{ String(c.experience.projects.length).padStart(2, '0') }}</div>
            <h3 class="card-title">{{ job.title }}</h3>
            <p v-if="job.note" class="sub">{{ job.note }}</p>
            <div v-if="job.stack.length" class="tags">
              <span v-for="t in job.stack" :key="t" class="mono tag">{{ t }}</span>
            </div>
            <ul class="bullets">
              <li v-for="b in shownBullets" :key="b">{{ b }}</li>
            </ul>
            <button v-if="job.bullets.length > BULLETS" class="mono more" @click="expanded = !expanded">
              {{ expanded ? c.experience.showLess : `${c.experience.showAll} · ${job.bullets.length}` }} {{ expanded ? '↑' : '↓' }}
            </button>
            <a v-if="job.github" :href="job.github" class="mono src-link" target="_blank" rel="noopener noreferrer">{{ c.projects.sourceLink }}</a>
          </div>
          </template>
          <template v-else>
          <div class="m-sec">
            <p class="lbl">{{ c.experience.label }}</p>
            <h2 class="h2">{{ c.experience.titleBefore }} <em>{{ c.experience.titleEm }}</em></h2>
            <div class="m-role">{{ c.experience.role }}</div>
            <div class="m-meta">{{ c.experience.company }} · {{ c.experience.period }}</div>
            <div class="m-acc">
              <div v-for="(p, i) in c.experience.projects" :key="p.title" class="acc" :class="{ open: openJob === i }">
                <button class="acc-head" :aria-expanded="openJob === i" @click="openJob = openJob === i ? -1 : i">
                  <span class="acc-text">
                    <span class="t">{{ p.title }}</span>
                    <span class="s mono">{{ i === 0 ? `${m.mainProject} · ` : '' }}{{ p.tags }}</span>
                  </span>
                  <span class="pl" aria-hidden="true">{{ openJob === i ? '−' : '+' }}</span>
                </button>
                <div v-if="openJob === i" class="acc-body">
                  <ul class="m-bl"><li v-for="b in jobPoints(i)" :key="b">{{ b }}</li></ul>
                  <button v-if="jobHasMore(i)" class="mono more" @click="jobAll = !jobAll">
                    {{ jobAll ? c.experience.showLess : `${c.experience.showAll} · ${p.bullets.length}` }} {{ jobAll ? '↑' : '↓' }}
                  </button>
                  <a v-if="p.github" :href="p.github" class="mono src-link" target="_blank" rel="noopener noreferrer">{{ c.projects.sourceLink }}</a>
                </div>
              </div>
            </div>
          </div>
          </template>
        </div>
      </section>

      <!-- 2 · skills -->
      <section id="skills" class="sec sec-skills" data-sec>
        <div class="stick" data-in>
          <template v-if="!lite">
          <div class="scrim scrim-center"></div>
          <div class="scrim scrim-sides"></div>
          <div class="skills-head">
            <p class="lbl lbl-center">{{ c.skills.label }}</p>
            <h2 class="h2"><template v-for="(w, k) in words(c.skills.titleBefore)" :key="k"><span v-if="w === 'I'" class="pronoun">I</span><template v-else>{{ w }}</template></template> <em>{{ c.skills.titleEm }}</em></h2>
          </div>
          <div class="skills-col skills-left">
            <div v-for="g in skillsLeft" :key="g.label">
              <div class="mono skill-label">{{ g.label }}</div>
              <div class="skill-value">{{ g.value }}</div>
            </div>
          </div>
          <div class="skills-col skills-right">
            <div v-for="g in skillsRight" :key="g.label">
              <div class="mono skill-label">{{ g.label }}</div>
              <div class="skill-value">{{ g.value }}</div>
            </div>
          </div>
          </template>
          <template v-else>
          <div class="m-sec">
            <p class="lbl">{{ c.skills.label }}</p>
            <h2 class="h2"><template v-for="(w, k) in words(c.skills.titleBefore)" :key="k"><span v-if="w === 'I'" class="pronoun">I</span><template v-else>{{ w }}</template></template> <em>{{ c.skills.titleEm }}</em></h2>
            <div class="m-seg" role="tablist">
              <button
                v-for="k in SKILL_TABS"
                :key="k"
                role="tab"
                :aria-selected="skillTab === k"
                @click="skillTab = k"
              >{{ m.skillTabs[k] }}</button>
            </div>
            <div class="m-chips" role="tabpanel">
              <span v-for="t in c.skills.tiles[skillTab]" :key="t" class="chip2">{{ t }}</span>
            </div>
            <div class="m-acc">
              <div v-if="c.skills.also" class="acc" :class="{ open: openSkill === 'also' }">
                <button class="acc-head" :aria-expanded="openSkill === 'also'" @click="openSkill = openSkill === 'also' ? null : 'also'">
                  <span class="acc-text"><span class="t">{{ c.skills.also.label }}</span></span>
                  <span class="pl" aria-hidden="true">{{ openSkill === 'also' ? '−' : '+' }}</span>
                </button>
                <p v-if="openSkill === 'also'" class="acc-body m-p">{{ c.skills.also.value }}</p>
              </div>
              <div v-if="c.skills.side.length" class="acc" :class="{ open: openSkill === 'side' }">
                <button class="acc-head" :aria-expanded="openSkill === 'side'" @click="openSkill = openSkill === 'side' ? null : 'side'">
                  <span class="acc-text"><span class="t">{{ m.designMarketing }}</span></span>
                  <span class="pl" aria-hidden="true">{{ openSkill === 'side' ? '−' : '+' }}</span>
                </button>
                <div v-if="openSkill === 'side'" class="acc-body">
                  <p v-for="g in c.skills.side" :key="g.label" class="m-p"><b>{{ g.label }}:</b> {{ g.value }}</p>
                </div>
              </div>
            </div>
          </div>
          </template>
        </div>
      </section>

      <!-- 3 · personal projects -->
      <section id="projects" class="sec sec-projects" data-sec>
        <div class="stick" data-in>
          <template v-if="!lite">
          <div class="scrim scrim-wide"></div>
          <div class="col pj-left">
            <p class="lbl">{{ c.projects.label }}</p>
            <h2 class="h2"><template v-for="(w, k) in words(c.projects.titleBefore)" :key="k"><span v-if="w === 'I'" class="pronoun">I</span><template v-else>{{ w }}</template></template> <em>{{ c.projects.titleEm }}</em></h2>
            <div class="list">
              <button
                v-for="(p, i) in c.projects.items"
                :key="i"
                class="pj"
                :aria-pressed="i === active"
                @click="select(i)"
              ><span>{{ String(i + 1).padStart(2, '0') }}</span>{{ p.name }}</button>
            </div>
          </div>
          <div class="pj-slot">
            <Transition name="card" mode="out-in">
              <ProjectCard
                :key="active"
                :project="project"
                :index="active"
                :total="c.projects.items.length"
                :source-link="c.projects.sourceLink"
                :hint="c.projects.switchHint"
                :screens-label="c.projects.screensLabel"
                @open="lightbox = $event"
              />
            </Transition>
          </div>
          </template>
          <template v-else>
          <div class="m-sec">
            <p class="lbl">{{ c.projects.label }}</p>
            <h2 class="h2"><template v-for="(w, k) in words(c.projects.titleBefore)" :key="k"><span v-if="w === 'I'" class="pronoun">I</span><template v-else>{{ w }}</template></template> <em>{{ c.projects.titleEm }}</em></h2>
            <div class="m-carousel" @scroll.passive="onCarousel">
              <ProjectCard
                v-for="(p, i) in c.projects.items"
                :key="i"
                class="m-slide"
                compact
                :project="p"
                :index="i"
                :total="c.projects.items.length"
                :source-link="c.projects.sourceLink"
                :hint="c.projects.switchHint"
                :screens-label="c.projects.screensLabel"
                @open="openShot(i, $event)"
              />
            </div>
            <div class="m-dots" aria-hidden="true">
              <i v-for="(_, i) in c.projects.items" :key="i" class="dot" :class="{ on: i === slide }"></i>
              <span class="m-swipe">{{ m.swipe }}</span>
            </div>
          </div>
          </template>
        </div>
      </section>

      <!-- 4 · contact -->
      <section id="contact" class="sec sec-contact" data-sec>
        <div class="stick" data-in>
          <template v-if="!lite">
          <div class="scrim scrim-contact"></div>
          <div class="contact">
            <p class="lbl lbl-center">{{ c.contact.label }}</p>
            <h2 class="h2 contact-title">{{ c.contact.titleBefore }} <em>{{ c.contact.titleEm }}</em></h2>
            <a :href="`mailto:${c.links.email}`" class="contact-email">{{ c.links.email }}</a>
            <div class="link-row link-row-center">
              <a v-for="l in links" :key="l.label" class="btn btn-o" :href="l.href" target="_blank" rel="noopener noreferrer">{{ l.label }} ↗</a>
              <a
                v-for="cv in content.cvLinks"
                :key="cv.kind"
                class="btn"
                :class="cv.kind === 'full' ? 'btn-p' : 'btn-o'"
                :href="cv.href"
                :download="cv.download"
              >{{ cv.label }}</a>
            </div>
          </div>
          <div class="mono contact-foot">
            <span>{{ c.contact.copyright }}</span><span>{{ c.languages }}</span>
          </div>
          </template>
          <template v-else>
          <div class="m-sec m-contact">
            <p class="lbl">{{ c.contact.label }}</p>
            <h2 class="h2">{{ c.contact.titleBefore }} <em>{{ c.contact.titleEm }}</em></h2>
            <a :href="`mailto:${c.links.email}`" class="m-email">{{ c.links.email }}</a>
            <div class="m-grid">
              <a v-for="l in links" :key="l.label" class="m-btno" :href="l.href" target="_blank" rel="noopener noreferrer">{{ l.label }} ↗</a>
              <a v-if="shortCvLink" class="m-btno" :href="shortCvLink.href" :download="shortCvLink.download">{{ shortCvLink.label }}</a>
            </div>
            <a v-if="fullCv" class="m-btnp m-wide" :href="fullCv.href" :download="fullCv.download">{{ fullCv.label }}</a>
            <p class="mono m-foot">{{ m.languagesShort }}<br />{{ c.contact.copyright }}</p>
          </div>
          </template>
        </div>
      </section>
    </div>

    <div class="layer-fx">
      <div class="stage">
        <div class="mono prog" aria-hidden="true">
          <span v-for="n in 5" :key="n" data-dot>{{ String(n - 1).padStart(2, '0') }}</span>
        </div>
        <div class="cur" data-cur style="opacity: 0"></div>
        <div class="intro" data-intro>
          <div class="intro-glow" data-ifade></div>
          <div data-iport class="intro-port">
            <svg viewBox="0 0 100 100" class="intro-ring" aria-hidden="true">
              <circle cx="50" cy="50" r="49" fill="none" stroke="rgba(242,201,214,.12)" stroke-width=".35" />
              <circle data-iring cx="50" cy="50" r="49" fill="none" stroke="#F2C9D6" stroke-width=".6" stroke-linecap="round" stroke-dasharray="307.9" stroke-dashoffset="307.9" transform="rotate(-90 50 50)" class="intro-ring-glow" />
            </svg>
            <div class="intro-pool"></div>
          </div>
          <div class="mono intro-pct" data-pct>00</div>
          <div class="mono intro-label" data-ifade>{{ c.loading }}</div>
          <button data-skip class="mono intro-skip" data-ifade>{{ c.skip }}</button>
        </div>
      </div>
    </div>

    <!-- the intro cat sits outside the veil's layers: no stacking context between it and the page,
         so mix-blend-mode: screen blends with the scene itself and its black never shows, even mid-leap -->
    <img data-icat alt="" class="intro-cat" :src="introCat" fetchpriority="high" />

    <Lightbox
      v-if="lightbox !== null"
      :images="project.images"
      :index="lightbox"
      :title="project.name"
      @update:index="lightbox = $event"
      @close="lightbox = null"
    />
  </div>
</template>

<style scoped>
.cw { position: relative; overflow: clip; color: #F4EAF0; background: #0D090F; }
.cw em {
  font-style: italic; font-weight: 200;
  background: linear-gradient(100deg, #F2C9D6 0%, #E9C7A6 30%, #D48FA8 55%, #B9A3D6 80%, #F2C9D6 100%);
  background-size: 260% 100%; -webkit-background-clip: text; background-clip: text; color: transparent;
  animation: cwshine 9s linear infinite; padding-right: .06em;
}
@keyframes cwshine { to { background-position: -260% 0; } }
@media (prefers-reduced-motion: reduce) { .cw em { animation: none; } }

.mono { font-family: 'JetBrains Mono', monospace; }
.lbl {
  display: flex; align-items: center; gap: 12px; margin: 0;
  font: 500 12px 'JetBrains Mono', monospace; letter-spacing: .18em; text-transform: uppercase; color: #E2C29E;
}
.lbl::before { content: ""; width: 6px; height: 6px; border-radius: 50%; background: #F2C9D6; box-shadow: 0 0 12px #D48FA8; flex: none; }
.lbl-center { justify-content: center; }
.pronoun { font-weight: 300; font-style: italic; margin: 0 .04em; } /* a slanted I can't pass for a bar */
.h2 { margin: 0; font-weight: 200; font-size: clamp(48px, 4.6vw, 72px); line-height: .95; letter-spacing: -.045em; }
.g {
  position: relative; background: linear-gradient(155deg, rgba(36,25,40,.95), rgba(18,12,20,.94) 60%);
  border: 1px solid rgba(242,201,214,.16); backdrop-filter: blur(16px) saturate(125%); -webkit-backdrop-filter: blur(16px) saturate(125%);
  box-shadow: inset 0 1px 0 rgba(255,255,255,.08), 0 30px 80px -40px rgba(0,0,0,.8);
}
.btn {
  display: inline-flex; align-items: center; gap: 10px; min-height: 52px; padding: 0 26px; border-radius: 999px;
  font: 500 15px 'Inter Tight', sans-serif; text-decoration: none; cursor: pointer;
  transition: transform .5s cubic-bezier(.2,.8,.2,1), background .4s;
}
.btn-s { min-height: 44px; padding: 0 18px; font-size: 14px; }
.btn-p { background: linear-gradient(120deg, #F2C9D6, #D48FA8 60%); color: #1A1219; border: 0; box-shadow: 0 10px 40px -12px rgba(212,143,168,.8); }
.btn-p:hover { transform: translateY(-3px); }
.btn-o { background: rgba(255,236,246,.04); color: #F4EAF0; border: 1px solid rgba(242,201,214,.32); }
.btn-o:hover { transform: translateY(-3px); background: rgba(255,236,246,.1); }
.link-row { display: flex; flex-wrap: wrap; gap: 10px; }
.link-row-center { justify-content: center; margin-top: 30px; }

/* ---------- layers ---------- */
.layer-gl { position: absolute; inset: 0; z-index: 0; pointer-events: none; }
.stage { position: sticky; top: 0; width: 100%; height: 100vh; }
.gl { display: block; width: 100%; height: 100%; }
.layer-text { position: relative; z-index: 1; pointer-events: none; }
.layer-fx { position: absolute; inset: 0; z-index: 3; pointer-events: none; }

.sec { position: relative; z-index: auto; padding: 0; scroll-margin-top: 0; }
/* one screen of sticky scene plus the scroll each section dwells for (same as before at 900px tall) */
.sec-hero { height: calc(100vh + 200px); }
.sec-exp { height: calc(100vh + 600px); }
.sec-skills { height: calc(100vh + 300px); }
.sec-projects { height: calc(100vh + 800px); }
.sec-contact { height: calc(100vh + 160px); }
.stick { position: sticky; top: 0; height: 100vh; will-change: opacity; }
@media (max-width: 900px) { .stage, .stick { height: 100svh; } }

/* the shade dissolves over its last ~240px, so there is never a hard line where it ends */
.scrim {
  position: absolute; inset: 0; pointer-events: none;
  -webkit-mask-image: linear-gradient(180deg, #000 calc(100% - 240px), transparent 100%);
  mask-image: linear-gradient(180deg, #000 calc(100% - 240px), transparent 100%);
}
.scrim-hero { background: linear-gradient(25deg, rgba(13,9,15,.95) 0%, rgba(13,9,15,.75) 35%, rgba(13,9,15,0) 60%); }
.scrim-left { background: linear-gradient(90deg, rgba(13,9,15,.96) 0%, rgba(13,9,15,.9) 34%, rgba(13,9,15,.45) 44%, rgba(13,9,15,0) 54%); }
/* experience: the job card on the right sits over the arch and the cat, so it gets its own dark side */
.scrim-exp { background: linear-gradient(270deg, rgba(13,9,15,.9) 0%, rgba(13,9,15,.75) 30%, rgba(13,9,15,0) 44%); }
.scrim-wide { background: linear-gradient(90deg, rgba(13,9,15,.94) 0%, rgba(13,9,15,.85) 20%, rgba(13,9,15,0) 28%); }
.scrim-center { background: radial-gradient(ellipse 55% 30% at 50% 16%, rgba(13,9,15,.85), rgba(13,9,15,0) 75%); }
.scrim-sides { background: linear-gradient(90deg, rgba(13,9,15,.92), rgba(13,9,15,.6) 26%, rgba(13,9,15,0) 36%, rgba(13,9,15,0) 64%, rgba(13,9,15,.6) 74%, rgba(13,9,15,.92)); }
.scrim-contact { background: radial-gradient(ellipse 60% 42% at 50% 30%, rgba(13,9,15,.9), rgba(13,9,15,0) 75%); }

/* shared column + list + card */
.col { position: absolute; display: flex; flex-direction: column; gap: 16px; pointer-events: auto; }
.list { min-height: 0; overflow-y: auto; scrollbar-width: thin; scrollbar-color: rgba(242,201,214,.3) transparent; }
.pj {
  display: flex; align-items: baseline; gap: 14px; width: 100%; padding: 8px 0; border: 0;
  border-bottom: 1px solid rgba(242,201,214,.12); background: none; color: #B9A9B5;
  font: 300 18px 'Inter Tight', sans-serif; letter-spacing: -.01em; text-align: left; cursor: pointer;
  transition: color .4s, padding .4s;
}
.pj span { font: 500 11px 'JetBrains Mono', monospace; color: #8E7F8A; flex: none; }
.pj:hover, .pj[aria-pressed="true"] { color: #F4EAF0; padding-left: 10px; }
.pj[aria-pressed="true"] span { color: #F2C9D6; }
.card {
  position: absolute; border-radius: 22px; padding: 24px 28px; pointer-events: auto; overflow-y: auto;
  scrollbar-width: thin; scrollbar-color: rgba(242,201,214,.3) transparent;
}
.card-title { margin: 0; font-weight: 400; font-size: 24px; letter-spacing: -0.02em; }
.kicker { font-size: 11px; letter-spacing: .14em; color: #E2C29E; margin-bottom: 8px; }
.sub { margin-top: 4px; font-size: 14px; color: #B9A9B5; }
.desc { margin: 0; font-size: 15px; line-height: 1.6; color: #CBBFC8; }
.card .desc { margin-top: 10px; }
.bullets { margin: 14px 0 0; padding: 0 0 0 18px; font-size: 14.5px; line-height: 1.6; color: #DCCFD8; }
.bullets li + li { margin-top: 6px; }
.stack { margin-top: 14px; font-size: 11.5px; line-height: 1.6; color: #B9A9B5; }
.src-link { display: inline-block; margin-top: 14px; font-size: 12px; color: #F2C9D6; }

/* ---------- 0 · about ---------- */
.lite-cat { display: none; }
.about { position: absolute; left: 56px; bottom: 56px; top: 110px; width: min(600px, 46vw); display: flex; flex-direction: column; justify-content: safe flex-end; gap: 16px; pointer-events: none; }
.about > * { pointer-events: auto; }
.hero-title { margin: 4px 0 4px; font-weight: 200; font-size: clamp(64px, min(9vw, 13vh), 150px); line-height: .84; letter-spacing: -0.06em; }
.summary { font-size: 16px; line-height: 1.6; color: #DCCFD8; }
.location { font-size: 12px; letter-spacing: .06em; color: #B9A9B5; }
.employment { margin-top: -8px; font-size: 13px; line-height: 1.5; color: #B9A9B5; }
.hero-hint { position: absolute; right: 56px; bottom: 60px; max-width: 280px; text-align: right; }
.hint { font-size: 15px; line-height: 1.6; color: #DCCFD8; }
.scroll-hint { margin-top: 18px; font-size: 12px; letter-spacing: .14em; color: #B9A9B5; }

/* ---------- 1 · experience ---------- */
.exp-left { left: 56px; top: 100px; bottom: 36px; width: 460px; }
.period { font-size: 12px; color: #E2C29E; }
.role { margin-top: 6px; font-size: 22px; letter-spacing: -0.02em; }
.company { margin-top: 2px; font-size: 14px; color: #B9A9B5; }
.stats { display: flex; flex-wrap: wrap; gap: 28px; }
.stat-num { font-weight: 200; font-size: 34px; letter-spacing: -0.04em; }
.stat-label { font-size: 12px; color: #B9A9B5; }
.exp-card { right: 56px; top: 110px; width: min(520px, 38vw); min-height: min(400px, calc(100% - 150px)); max-height: calc(100% - 150px); }
.tags { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 14px; }
.tag { padding: 4px 10px; border-radius: 999px; border: 1px solid rgba(242,201,214,.22); background: rgba(255,236,246,.05); font-size: 11.5px; color: #E6DAE2; }
.more {
  margin-top: 14px; padding: 8px 14px; border-radius: 999px; border: 1px solid rgba(242,201,214,.28);
  background: rgba(255,236,246,.04); color: #F2C9D6; font-size: 12px; cursor: pointer; transition: background .25s;
}
.more:hover { background: rgba(255,236,246,.1); }

/* ---------- 2 · skills ---------- */
.skills-head { position: absolute; left: 0; right: 0; top: 100px; text-align: center; display: flex; flex-direction: column; gap: 16px; }
.skills-col { position: absolute; top: 240px; bottom: 30px; width: min(380px, 28vw); display: flex; flex-direction: column; gap: 20px; overflow-y: auto; pointer-events: auto; scrollbar-width: none; }
.skills-left { left: 56px; }
.skills-right { right: 56px; text-align: right; }
.skill-label { font-size: 11px; letter-spacing: .14em; text-transform: uppercase; color: #E2C29E; }
.skill-value { margin-top: 6px; font-size: 15px; line-height: 1.55; color: #EADFE6; }

/* ---------- 3 · personal projects ---------- */
.pj-left { left: 56px; top: 100px; bottom: 36px; width: 330px; }
/* the open project: the card from the design canvas, 400px wide on the right */
.pj-slot { position: absolute; right: 120px; top: 120px; width: 400px; max-height: calc(100% - 150px); overflow-y: auto; pointer-events: auto; scrollbar-width: none; border-radius: 22px; }
@media (max-height: 820px) { .pj-slot { top: 96px; max-height: calc(100% - 112px); } }
.card-enter-active, .card-leave-active { transition: opacity .35s ease, transform .45s cubic-bezier(.2,.8,.2,1); }
.card-enter-from { opacity: 0; transform: translateX(40px) scale(.97); }
.card-leave-to { opacity: 0; transform: translateX(-20px) scale(.98); }
@media (prefers-reduced-motion: reduce) { .card-enter-active, .card-leave-active { transition: opacity .2s; } .card-enter-from, .card-leave-to { transform: none; } }

/* ---------- 4 · contact ---------- */
.contact { position: absolute; left: 0; right: 0; top: 150px; text-align: center; pointer-events: auto; padding: 0 24px; display: flex; flex-direction: column; align-items: center; gap: 18px; }
.contact-title { font-size: clamp(56px, 7vw, 120px); }
.contact-email {
  display: inline-block; margin-top: 8px; font-weight: 200; font-size: clamp(26px, 2.8vw, 42px); letter-spacing: -0.02em;
  color: #F4EAF0; text-decoration: none; border-bottom: 1px solid rgba(242,201,214,.4); padding-bottom: 6px;
}
.link-row-center { margin-top: 12px; }
.contact-foot {
  position: absolute; left: 56px; right: 56px; bottom: 24px; display: flex; flex-wrap: wrap;
  justify-content: space-between; gap: 16px; font-size: 13px; color: #DCCFD8;
}
.contact-foot span {
  padding: 8px 14px; border-radius: 999px; background: rgba(13,9,15,.82);
  border: 1px solid rgba(242,201,214,.12); backdrop-filter: blur(8px); -webkit-backdrop-filter: blur(8px);
}

/* ---------- overlay: progress, cursor, loading veil ---------- */
.prog {
  position: absolute; right: 24px; top: 50%; transform: translateY(-50%); display: flex; flex-direction: column;
  gap: 14px; font-size: 11px; color: #8E7F8A; text-align: right; pointer-events: none;
}
.cur {
  position: absolute; left: 0; top: 0; width: 34px; height: 34px; margin: -17px 0 0 -17px; border-radius: 50%;
  border: 1px solid rgba(242,201,214,.6); pointer-events: none; transition: width .35s, height .35s, margin .35s, background .35s; z-index: 40;
}
.cur.big { width: 70px; height: 70px; margin: -35px 0 0 -35px; background: rgba(242,201,214,.08); }
@media (hover: none) { .cur { display: none; } }

.intro {
  position: absolute; inset: 0; z-index: 50; background: #000; overflow: hidden; pointer-events: auto;
  transition: opacity .7s cubic-bezier(.6,0,.2,1);
}
.intro.out { opacity: 0; pointer-events: none; }
.intro-glow { position: absolute; inset: 0; background: radial-gradient(ellipse 46% 42% at 50% 52%, rgba(212,143,168,.10), rgba(0,0,0,0) 70%); }
.intro-port {
  position: absolute; left: 50%; top: 52%; width: min(46vh, 420px); height: min(46vh, 420px);
  transform: translate(-50%, -50%); will-change: opacity;
}
.intro-ring { position: absolute; inset: 0; width: 100%; height: 100%; overflow: visible; }
.intro-ring-glow { filter: drop-shadow(0 0 3px rgba(242,201,214,.8)); }
.intro-pool { position: absolute; left: 22%; right: 22%; bottom: 17%; height: 10%; border-radius: 50%; background: radial-gradient(closest-side, rgba(242,201,214,.22), rgba(0,0,0,0)); }
/* same spot and size the script gives the sitting cat, so it is there from the first paint */
.intro-cat {
  position: fixed; z-index: 8; pointer-events: none; left: 50%; top: calc(52% + min(46vh, 420px) * .33); height: calc(min(46vh, 420px) * .5 * 1.365 / 1.4); width: auto; /* tail frames are framed for h 1.365, the sitting cat for 1.4 */
  transform: translate(-50%, -100%); mix-blend-mode: screen; will-change: transform, opacity;
}
.intro-pct { position: absolute; left: 50%; top: calc(52% + min(23vh, 210px) + 28px); transform: translateX(-50%); font-size: 12px; letter-spacing: .3em; color: #B9A9B5; }
.intro-label { position: absolute; left: 56px; bottom: 44px; font-size: 12px; letter-spacing: .16em; color: #B9A9B5; }
.intro-skip {
  position: absolute; right: 56px; top: 34px; min-height: 44px; padding: 0 16px; border-radius: 999px;
  border: 1px solid rgba(242,201,214,.3); background: transparent; color: #B9A9B5; font-size: 12px; cursor: pointer;
}

/* ---------- static layout: phones, or no WebGL ---------- */
.cw.lite {
  background:
    radial-gradient(ellipse 90% 40% at 70% 4%, rgba(212,143,168,.22), transparent 60%),
    radial-gradient(ellipse 80% 30% at 10% 55%, rgba(185,163,214,.12), transparent 60%),
    #0D090F;
}
/* no stacking contexts here, so the cat's black jpg background blends away (screen) against the page */
.cw.lite .layer-gl, .cw.lite .layer-fx, .cw.lite .scrim, .cw.lite .gl-only { display: none; }
.cw.lite .layer-text { pointer-events: auto; z-index: auto; }
.cw.lite .sec { height: auto; scroll-margin-top: 64px; }
.cw.lite .stick {
  position: relative; height: auto; display: flex; flex-direction: column; gap: 28px;
  padding: 72px 20px 40px; max-width: 760px; margin: 0 auto; will-change: auto;
}
.cw.lite .stick > * { position: static; width: auto; max-width: none; max-height: none; overflow: visible; }
.cw.lite .sec-hero .stick { padding-top: 88px; }
.cw.lite .lite-cat { display: block; width: min(70vw, 340px); height: auto; margin: 0 auto -8px; mix-blend-mode: screen; }
.cw.lite .h2 { font-size: clamp(38px, 11vw, 56px); }

/* phone with WebGL: the stairs and the cat stay behind as a fixed backdrop while the content scrolls over them */
.cw.lite.gl { background: #0D090F; }
.cw.lite.gl .layer-gl { display: block; position: fixed; inset: 0; z-index: 0; transition: opacity .5s; }
/* the largest viewport height never changes when the address bar slides, so the canvas is never stretched */
.cw.lite.gl .layer-gl { bottom: auto; height: 100vh; height: 100lvh; }
.cw.lite.gl.covered .layer-gl { opacity: .25; }
.cw.lite.gl .layer-gl::after {
  content: ""; position: absolute; inset: 0; pointer-events: none;
  background: linear-gradient(180deg, rgba(9,6,11,0) 0%, rgba(9,6,11,0) 34%, rgba(9,6,11,.6) 44%, rgba(9,6,11,.82) 100%); /* dark only below the cat */
}
.cw.lite.gl .layer-gl .stage, .cw.lite.gl .layer-fx .stage { position: absolute; inset: 0; height: 100%; }
.cw.lite.gl .layer-fx, .cw.lite.pending .layer-fx { display: block; position: fixed; inset: 0; z-index: 7; }
.cw.lite.pending .layer-fx .stage { position: absolute; inset: 0; height: 100%; } /* the loading veil covers the header too */
.cw.lite.gl .prog, .cw.lite.gl .cur, .cw.lite.gl .lite-cat { display: none; }
.cw.lite:not(.gl):not(.pending) .intro-cat { display: none; } /* no WebGL: no intro */
.cw.lite.gl .stick { padding-top: 38vh; padding-top: 38svh; }
.cw.lite.gl .sec-hero .stick { padding-top: 40vh; padding-top: 40svh; }
/* phone: every section starts on a fresh screen, the next one never peeks into the current */
.cw.lite.gl .sec-hero { min-height: 100vh; min-height: 100svh; }
.cw.lite.gl .sec-exp .stick, .cw.lite.gl .sec-skills .stick, .cw.lite.gl .sec-projects .stick { padding-bottom: 22vh; }
.cw.lite.gl .layer-text { text-shadow: 0 1px 14px rgba(9,6,11,.95), 0 0 3px rgba(9,6,11,.7); }

/* ---------- phone sections (design canvas: "Mobile") ---------- */
.m-hero, .m-sec { display: flex; flex-direction: column; gap: 14px; }
/* phone hero: centred name, role line, one CV button and a quiet contact link */
.m-hero { align-items: center; text-align: center; gap: 18px; }
.m-hero .m-status { align-self: center; }
.m-hero .m-name em { color: #F2C9D6; font-style: italic; }
.m-hrole { margin: -4px 0 0; font-size: 12px; letter-spacing: .22em; text-transform: uppercase; color: #B9AAB4; }
.m-hbtns { display: flex; flex-direction: column; align-items: center; gap: 16px; margin-top: 10px; }
.m-hbtns .m-btnp { min-width: 200px; height: 52px; font-size: 16px; }
.m-hlink { color: #F2C9D6; font-size: 16px; text-decoration: none; }
.m-status {
  align-self: flex-start; display: inline-flex; align-items: center; gap: 8px; font-size: 10.5px; letter-spacing: .08em;
  text-transform: uppercase; color: #DCCFD8; padding: 7px 12px; border-radius: 999px;
  border: 1px solid rgba(226,194,158,.3); background: rgba(226,194,158,.06); text-shadow: none;
}
.m-status i { width: 6px; height: 6px; border-radius: 50%; background: #E2C29E; box-shadow: 0 0 8px #E2C29E; }
.m-name { margin: 0; font-weight: 200; font-size: clamp(44px, 14vw, 64px); line-height: .95; letter-spacing: -.05em; }
.m-lead { font-size: 16px; line-height: 1.5; color: #DCCFD8; }
.m-stats { display: flex; gap: 8px; }
.stile { flex: 1; min-width: 0; border-radius: 14px; padding: 10px 12px; border: 1px solid rgba(242,201,214,.14); background: rgba(24,16,26,.5); }
.stile b { display: block; font-weight: 200; font-size: 26px; letter-spacing: -.04em; line-height: 1; }
.stile i { font-style: normal; font-size: 11px; color: #9E8F9B; }
.m-btns { display: flex; flex-wrap: wrap; gap: 10px; }
.m-btnp, .m-btno {
  flex: 1 1 auto; display: inline-flex; align-items: center; justify-content: center; min-height: 48px; padding: 0 18px;
  border-radius: 999px; font: 500 14px 'Inter Tight', sans-serif; text-decoration: none; white-space: nowrap; text-shadow: none;
}
.m-btnp { background: #F2C9D6; color: #1A111C; }
.m-btno { border: 1px solid rgba(242,201,214,.3); color: #F4EAF0; background: rgba(24,16,26,.45); }
.m-role { font-size: 18px; letter-spacing: -.01em; }
.m-meta { margin-top: -8px; font-size: 13px; color: #B9A9B5; }
.m-acc { display: flex; flex-direction: column; }
.acc { border-bottom: 1px solid rgba(242,201,214,.1); }
.acc.open {
  margin: 6px 0; padding: 2px 14px 14px; border: 1px solid rgba(242,201,214,.16); border-radius: 18px;
  background: rgba(24,16,26,.58); backdrop-filter: blur(18px) saturate(1.15); -webkit-backdrop-filter: blur(18px) saturate(1.15);
}
.acc-head {
  width: 100%; min-height: 48px; display: flex; justify-content: space-between; align-items: center; gap: 10px; padding: 12px 0;
  border: 0; background: none; color: inherit; font: inherit; text-align: left; cursor: pointer;
}
.acc-text { display: flex; flex-direction: column; min-width: 0; }
.acc .t { font-size: 16px; font-weight: 300; color: #DCCFD8; }
.acc.open .t { color: #F4EAF0; font-weight: 400; }
.acc .s { margin-top: 3px; font-size: 10px; letter-spacing: .04em; color: #8E7F8A; }
.pl { flex: none; width: 28px; height: 28px; border-radius: 50%; border: 1px solid rgba(242,201,214,.25); display: flex; align-items: center; justify-content: center; color: #F2C9D6; font-size: 15px; }
.m-bl { margin: 0; padding: 0; list-style: none; color: #DCCFD8; font-size: 14px; line-height: 1.45; }
.m-bl li { position: relative; padding-left: 16px; margin-top: 7px; }
.m-bl li::before { content: ''; position: absolute; left: 0; top: .62em; width: 5px; height: 5px; border-radius: 50%; background: #F2C9D6; box-shadow: 0 0 8px rgba(242,201,214,.7); }
.m-p { margin: 0 0 8px; font-size: 14px; line-height: 1.5; color: #DCCFD8; }
.m-p b { font-weight: 500; color: #F4EAF0; }
.m-seg { display: flex; gap: 4px; padding: 4px; border-radius: 999px; border: 1px solid rgba(242,201,214,.16); background: rgba(24,16,26,.5); }
.m-seg button {
  flex: 1; min-width: 0; min-height: 40px; padding: 0 4px; border: 0; border-radius: 999px; background: transparent; color: #9E8F9B;
  font: 500 12.5px 'Inter Tight', sans-serif; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; cursor: pointer;
}
.m-seg button[aria-selected="true"] { background: #F2C9D6; color: #1A111C; }
.m-chips { display: flex; flex-wrap: wrap; gap: 8px; }
.chip2 { font-size: 13px; padding: 8px 12px; border-radius: 12px; border: 1px solid rgba(242,201,214,.16); background: rgba(24,16,26,.5); color: #DCCFD8; }
.m-carousel { display: flex; gap: 12px; margin: 0 -20px; padding: 0 20px 6px; overflow-x: auto; scroll-snap-type: x mandatory; scroll-padding: 0 20px; scrollbar-width: none; text-shadow: none; }
.m-carousel::-webkit-scrollbar { display: none; }
.m-slide { flex: 0 0 86%; scroll-snap-align: start; }
.m-dots { display: flex; align-items: center; gap: 6px; }
.dot { display: block; width: 7px; height: 7px; border-radius: 50%; background: rgba(242,201,214,.3); transition: width .25s, background .25s; }
.dot.on { width: 20px; border-radius: 4px; background: #F2C9D6; }
.m-swipe { margin-left: auto; font-size: 12px; color: #9E8F9B; }
.m-email {
  align-self: flex-start; max-width: 100%; overflow-wrap: anywhere; font-weight: 200; font-size: clamp(22px, 7vw, 30px); letter-spacing: -.02em;
  color: #F4EAF0; text-decoration: none; border-bottom: 1px solid rgba(242,201,214,.4); padding-bottom: 6px;
}
.m-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }
.m-grid .m-btno { padding: 0 10px; min-width: 0; width: 100%; box-sizing: border-box; overflow: hidden; }
/* last screen: the contact block sits at the bottom, so the landing with the cat stays above it */
.cw.lite.gl .sec-contact .stick { min-height: 100vh; min-height: 100svh; box-sizing: border-box; justify-content: flex-end; padding-bottom: 28px; }
.m-wide { width: 100%; }
.m-foot { font-size: 11.5px; line-height: 1.7; color: #9E8F9B; }
/* small phones (320–360px wide) */
@media (max-width: 360px) {
  .cw.lite .stick { padding-left: 16px; padding-right: 16px; }
  .m-carousel { margin: 0 -16px; padding: 0 16px 6px; scroll-padding: 0 16px; }
  .m-slide { flex-basis: 90%; }
  .stile { padding: 8px 9px; }
  .stile b { font-size: 22px; }
  .stile i { font-size: 10px; }
  .m-btnp, .m-btno { font-size: 13px; padding: 0 12px; }
  .chip2 { font-size: 12px; padding: 7px 10px; }
  .acc .t { font-size: 15px; }
  .m-seg button { font-size: 11.5px; }
}
</style>
