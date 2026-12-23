/** Site languages, in the order shown in the switcher. The first one is the default. */
export const LOCALES = ['en', 'sr', 'ru'] as const
export type Locale = (typeof LOCALES)[number]

export interface NavLink {
  href: string
  label: string
}

export type SocialId = 'github' | 'instagram' | 'linkedin' | 'email'

export interface SocialLink {
  id: SocialId
  title: string
  href: string
}

export interface ConsoleLine {
  symbol: string
  text: string
  tone: 'default' | 'warn' | 'ok'
  symbolAccent?: boolean
}

export interface CodeSingle {
  kind: 'single'
  filename: string
  html: string
}

export interface CodeTabs {
  kind: 'tabs'
  tabs: { label: string; html: string }[]
}

export type ProjectCode = CodeSingle | CodeTabs

export type ProjectResult =
  | { kind: 'console'; lines: ConsoleLine[] }
  | { kind: 'stats'; stats: { num: string; label: string }[] }
  | { kind: 'chat'; bubble: string; meta: string }
  | { kind: 'live'; text: string }
  | { kind: 'game' }
  | { kind: 'memory' }
  | { kind: 'whack' }

export interface ShowcaseProject {
  id: string
  tabLabel: string
  status: string
  title: string
  description: string
  stack: string[]
  githubUrl?: string
  code?: ProjectCode
  result?: ProjectResult
}

export interface TimelineHighlight {
  label: string
  bullets: string[]
}

export interface EducationItem {
  institution: string
  degree: string
  credential: string
  period: string
  note: string
}

export interface TimelineItem {
  when: string
  title: string
  company: string
  description: string
  highlights: TimelineHighlight[]
}

export type FactIconName =
  | 'bolt'
  | 'network'
  | 'rocket'
  | 'award'
  | 'clipboard'
  | 'trending'
  | 'bot'
  | 'berry'
  | 'palette'
  | 'cat'
  | 'pin'
  | 'plane'
  | 'car'
  | 'sparkle'
  | 'globe'

export interface AboutFact {
  icon: FactIconName
  text: string
}

export interface GalleryItem {
  image: string
  caption: string
}

export interface SkillGroup {
  label: string
  tiles: string[]
}

interface CrystalSectionTitle {
  label: string
  titleBefore: string
  titleEm: string
}

/** A job project in the experience section. */
export interface CrystalJobProject {
  title: string
  tags?: string
  note?: string
  stack: string[]
  bullets: string[]
  github?: string
}

/** A personal project: list entry, detail card and a 3D card on the orbit. */
export interface CrystalProject {
  name: string
  title: string
  kicker: string
  summary?: string
  bullets: string[]
  stack: string[]
  github?: string
  images: string[]
  portrait: boolean
}

/** Texts and data of the 3D crystal-cat page, built from the CV content. */
export interface CrystalContent {
  firstName: string
  lastName: string
  role: string
  summary: string
  catHint: string
  scrollHint: string
  loading: string
  skip: string
  effects: string
  location: string
  /** How a contract can be made (sole proprietor, residence permit, B2B). */
  employment: string
  languages: string
  nav: { experience: string; skills: string; projects: string; contact: string }
  experience: CrystalSectionTitle & {
    stats: { value: string; label: string }[]
    showAll: string
    showLess: string
    period: string
    role: string
    company: string
    description: string
    projects: CrystalJobProject[]
  }
  skills: CrystalSectionTitle & {
    groups: { label: string; value: string }[]
    /** Phone: chips per tab, plus the side groups that open on tap. */
    tiles: { backend: string[]; frontend: string[]; data: string[]; devops: string[] }
    also: { label: string; value: string } | null
    side: { label: string; value: string }[]
  }
  projects: CrystalSectionTitle & { sourceLink: string; screenshots: string; switchHint: string; screensLabel: string; items: CrystalProject[] }
  contact: CrystalSectionTitle & { copyright: string }
  mobile: import('./schema.ts').CrystalMobileTexts
  links: { email: string; github: string; linkedin: string; instagram: string }
}

export interface SiteContent {
  crystal: CrystalContent
  navLinks: NavLink[]
  socialLinks: SocialLink[]
  logo: { base: string; accent: string }
  cvLinks: { kind: 'full' | 'short'; label: string; href: string; download: string }[]
  hero: {
    eyebrow: string
    titleWhite: string
    titlePink: string
    subtitle: string
    ctaPrimary: string
    sticker1: string
    sticker2: string
  }
  skillsStickerText: string
  liveStickerText: string
  projectsSectionTitle: string
  codeOnGithubText: string
  seeGalleryText: string
  showcaseProjects: ShowcaseProject[]
  gallery: { sectionTitle: string; subtitle: string; items: GalleryItem[] }
  skillsSectionTitle: string
  skillGroups: SkillGroup[]
  experienceSectionTitle: string
  timeline: TimelineItem[]
  aboutSectionTitle: string
  aboutText: string
  aboutFacts: AboutFact[]
  personalFacts: AboutFact[]
  educationSectionTitle: string
  education: EducationItem[]
  coursesLabel: string
  courses: string[]
  footer: {
    headingBefore: string
    headingAfter: string
    headingHighlight: string
    email: string
    location: string
    stickyLine1: string
    stickyLine2: string
  }
  footerBottom: string
  common: { scoreLabel: string; bestLabel: string }
  runner: { startHint: string; gameOverText: string; restartHint: string }
  memory: { movesLabel: string; winText: string; playAgainHint: string }
  whack: { startHint: string; timeLabel: string; gameOverText: string; restartHint: string }
}
