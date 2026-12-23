import type { Locale, ShowcaseProject, SiteContent } from './types'
import type { LocaleData, ProfileData, ShowcaseKey, SkillGroupKey } from './schema'
import { cvPath, resolveContent } from './resolve'
import * as code from './shared'
import profileYaml from '../../content/profile.yaml'
import ruYaml from '../../content/ru.yaml'
import enYaml from '../../content/en.yaml'
import srYaml from '../../content/sr.yaml'

// The Vite content plugin validates these files before they get here.
const profile = profileYaml as ProfileData
const locales = { en: enYaml, sr: srYaml, ru: ruYaml } as Record<Locale, LocaleData>

const base = import.meta.env.BASE_URL
const SKILL_GROUPS: SkillGroupKey[] = ['backend', 'frontend', 'mobile', 'data', 'devops', 'design']

/** The site keeps the full-stack groups up front and folds side skills into one group at the end. */
function siteSkillGroups(groups: { label: string; value: string }[], fold?: { secondary: number[]; into: number }) {
  if (!fold || !groups[fold.into]) return groups
  const extra = fold.secondary.filter((i) => groups[i]).map((i) => `${groups[i].label}: ${groups[i].value}`)
  const merged = { ...groups[fold.into], value: [groups[fold.into].value, ...extra].join(' · ') }
  return [...groups.filter((_, i) => i !== fold.into && !fold.secondary.includes(i)), merged]
}

export function buildContent(locale: Locale): SiteContent {
  const resolved = resolveContent(profile, locales[locale], locale)
  const t = resolved.texts.site
  const { contacts } = profile

  const showcase = (key: ShowcaseKey, id: string, extra: Partial<ShowcaseProject> = {}): ShowcaseProject => ({
    id,
    tabLabel: t.projects[key].tabLabel,
    status: t.projects[key].status,
    title: t.projects[key].title,
    description: t.projects[key].description,
    stack: profile.projects[key].stack,
    githubUrl: profile.projects[key].github,
    ...extra,
  })

  const c = t.crystal
  const [firstName, ...rest] = resolved.texts.cv.name.split(' ')
  const cv = resolved.cv.full
  const job = resolved.timeline[0]
  const crystal: SiteContent['crystal'] = {
    firstName,
    lastName: rest.join(' '),
    role: c.role,
    summary: cv.summary,
    catHint: c.catHint,
    scrollHint: c.scrollHint,
    loading: c.loading,
    skip: c.skip,
    effects: c.effects,
    location: `${resolved.texts.status.location} · ${resolved.texts.status.formats}`,
    employment: resolved.texts.status.employment,
    languages: cv.languagesLine,
    nav: c.nav,
    experience: {
      ...c.experience,
      period: job.when,
      role: job.title,
      company: job.company,
      description: job.description,
      projects: job.highlights.map((h, i) => {
        // "Marketing & Design (course project, …)" → short title + note
        const [, title = h.label, note] = /^(.+?)\s*\((.+)\)$/.exec(h.label) ?? []
        // a leading "Stack: A, B, C." bullet becomes tags
        const stackLine = /^\S{3,6}:\s+(.+?)\.?$/.exec(h.bullets[0] ?? '')
        return {
          title,
          note,
          stack: stackLine ? stackLine[1].split(/,\s*/) : [],
          bullets: stackLine ? h.bullets.slice(1) : h.bullets,
          github: profile.crystal.experience[i]?.github,
          tags: profile.crystal.experience[i]?.tags,
        }
      }),
    },
    skills: {
      ...c.skills,
      groups: siteSkillGroups(cv.skillGroups, profile.crystal.skills),
      tiles: { backend: profile.skillTiles.backend, frontend: profile.skillTiles.frontend, data: profile.skillTiles.data, devops: profile.skillTiles.devops },
      also: profile.crystal.skills ? cv.skillGroups[profile.crystal.skills.into] ?? null : null,
      side: (profile.crystal.skills?.secondary ?? []).map((i) => cv.skillGroups[i]).filter(Boolean),
    },
    projects: {
      ...c.projects,
      items: cv.personalProjects.map((p, i) => {
        const extra = profile.crystal.projects[i] ?? {}
        return {
          name: extra.name ?? p.title.split(' – ')[0],
          title: p.title,
          kicker: (p.status ?? c.projects.kicker).toUpperCase(),
          summary: p.summary,
          bullets: p.siteBullets ?? p.bullets,
          // "Tech stack: React, SQLite" → ["React", "SQLite"]
          stack: p.techStack.replace(/^[^:]*:\s*/, '').split(/,\s*/),
          github: extra.github,
          images: (extra.images ?? []).map((file) => `${base}${file}`),
          portrait: !!extra.portrait,
        }
      }),
    },
    contact: c.contact,
    mobile: c.mobile,
    links: { email: contacts.email, github: contacts.github, linkedin: contacts.linkedin, instagram: contacts.instagram },
  }

  return {
    crystal,
    navLinks: [
      { href: '#about', label: t.nav.about },
      { href: '#work', label: t.nav.work },
      { href: '#gallery', label: t.nav.gallery },
      { href: '#experience', label: t.nav.experience },
      { href: '#skills', label: t.nav.skills },
      { href: '#contact', label: t.nav.contact },
    ],
    socialLinks: [
      { id: 'github', title: 'GitHub', href: contacts.github },
      { id: 'instagram', title: 'Instagram', href: contacts.instagram },
      { id: 'linkedin', title: 'LinkedIn', href: contacts.linkedin },
      { id: 'email', title: 'Email', href: `mailto:${contacts.email}` },
    ],
    logo: t.logo,
    cvLinks: (['short', 'full'] as const).map((kind) => ({
      kind,
      label: t.cvButtons[kind],
      href: `${base}${cvPath(locale, kind)}`,
      download: resolved.cv[kind].fileName,
    })),
    hero: { eyebrow: resolved.texts.status.eyebrow, ...t.hero },
    skillsStickerText: t.skillsStickerText,
    liveStickerText: t.liveStickerText,
    projectsSectionTitle: t.projectsSectionTitle,
    codeOnGithubText: t.codeOnGithubText,
    seeGalleryText: t.seeGalleryText,
    gallery: {
      sectionTitle: t.gallery.sectionTitle,
      subtitle: t.gallery.subtitle,
      items: profile.gallery.map((file, i) => ({ image: `${base}${file}`, caption: t.gallery.captions[i] })),
    },
    showcaseProjects: [
      showcase('langLib', 'langlib'),
      showcase('flashcards', 'flashcards'),
      showcase('cdrParser', 'cdr-parser'),
      showcase('moderation', 'moderation'),
      showcase('sticker', 'sticker', {
        code: {
          kind: 'tabs',
          tabs: [
            { label: 'CSS', html: code.buildStickerCssTab(t.projects.sticker.cssComment) },
            { label: 'HTML', html: code.buildStickerHtmlTab(t.projects.sticker.htmlComment, t.skillsStickerText) },
            { label: 'React', html: code.buildStickerReactTab(t.projects.sticker.reactComment, t.skillsStickerText) },
          ],
        },
        result: { kind: 'live', text: t.liveStickerText },
      }),
      showcase('catRunner', 'cat-runner', {
        code: { kind: 'single', filename: code.catRunnerFilename, html: code.catRunnerCode },
        result: { kind: 'game' },
      }),
      showcase('memoryGame', 'memory-game', {
        code: { kind: 'single', filename: code.memoryGameFilename, html: code.memoryGameCode },
        result: { kind: 'memory' },
      }),
      showcase('whackAMole', 'whack-a-mole', {
        code: { kind: 'single', filename: code.whackAMoleFilename, html: code.whackAMoleCode },
        result: { kind: 'whack' },
      }),
    ],
    skillsSectionTitle: t.skillsSectionTitle,
    skillGroups: SKILL_GROUPS.map((key) => ({ label: t.skillGroupLabels[key], tiles: profile.skillTiles[key] })),
    experienceSectionTitle: t.experienceSectionTitle,
    timeline: resolved.timeline,
    aboutSectionTitle: t.aboutSectionTitle,
    aboutText: t.aboutText,
    aboutFacts: t.aboutFacts,
    personalFacts: t.personalFacts,
    educationSectionTitle: t.educationSectionTitle,
    education: resolved.education,
    coursesLabel: t.coursesLabel,
    courses: resolved.courses,
    footer: { ...t.footer, email: contacts.email },
    footerBottom: t.footerBottom,
    common: t.common,
    runner: t.runner,
    memory: t.memory,
    whack: t.whack,
  }
}
