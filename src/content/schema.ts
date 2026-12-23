// Shape of the YAML files in /content. Kept free of DOM/Vite APIs: it is
// shared by the site (via Vite) and the Node scripts that build the PDFs.
import type { FactIconName } from './types.ts'

/** A plain string is shown on both the site and the PDF; an object picks per target. */
export type Variant = string | { site?: string; cv?: string }
export type Target = 'site' | 'cv'

export type SkillGroupKey = 'backend' | 'frontend' | 'mobile' | 'data' | 'devops' | 'design'
export type ShowcaseKey =
  | 'langLib'
  | 'flashcards'
  | 'cdrParser'
  | 'moderation'
  | 'sticker'
  | 'catRunner'
  | 'memoryGame'
  | 'whackAMole'

interface SectionTitle {
  label: string
  titleBefore: string
  titleEm: string
}

/** Labels of the 3D page. Its content comes from the CV data (summary, experience, skills, personal projects). */
export interface CrystalTexts {
  role: string
  catHint: string
  scrollHint: string
  loading: string
  skip: string
  effects: string
  nav: { experience: string; skills: string; projects: string; contact: string }
  experience: SectionTitle & { stats: { value: string; label: string }[]; showAll: string; showLess: string }
  skills: SectionTitle
  projects: SectionTitle & { kicker: string; sourceLink: string; screenshots: string; switchHint: string; screensLabel: string }
  contact: SectionTitle & { copyright: string }
  mobile: CrystalMobileTexts
}

/** Phone layout: less text on screen, the rest opens on tap. */
export interface CrystalMobileTexts {
  status: string
  role: string
  lead: string
  downloadCv: string
  contact: string
  menu: string
  close: string
  language: string
  effects: string
  mainProject: string
  mainBullets: string[]
  skillTabs: { backend: string; frontend: string; data: string; devops: string }
  designMarketing: string
  swipe: string
  languagesShort: string
}

/** Per-item extras of the 3D page, matched by position to the CV's experience projects and personal projects. */
export interface CrystalProfile {
  /** `tags`: a one-line stack shown under a collapsed job project on phones. */
  experience: { github?: string; tags?: string }[]
  projects: { name?: string; portrait?: boolean; images?: string[]; github?: string }[]
  /** Site only: CV skill groups (by index) folded into another group, e.g. design and marketing into "also worked with". */
  skills?: { secondary: number[]; into: number }
}

export interface ProfileData {
  birthMonth: string
  job: { start: string; end?: string }
  numbers: Record<string, number>
  contacts: { email: string; github: string; linkedin: string; instagram: string; site: string }
  cvMaxPages: { full: number; short: number }
  winterTheme: 'auto' | 'on' | 'off'
  skillTiles: Record<SkillGroupKey, string[]>
  projects: Record<ShowcaseKey, { stack: string[]; github?: string }>
  gallery: string[]
  crystal: CrystalProfile
}

interface ShowcaseTexts {
  tabLabel: string
  status: string
  title: string
  description: string
}

export interface CvPersonalProject {
  title: string
  status?: string
  summary?: string
  bullets: string[]
  /** Site only: shorter points for the project card (the PDF keeps `bullets`). */
  siteBullets?: string[]
  techStack: string
}

export interface LocaleData {
  status: { eyebrow: string; location: string; formats: string; seeking: string; employment: string }
  languages: { name: string; level: string }[]
  experience: {
    company: Variant
    role: Variant
    description: Variant
    projects: { title: Variant; summary?: Variant; bullets: Variant[] }[]
  }
  education: { institution: string; degree: Variant; credential: string; period: Variant; note: string }[]
  courses: { text: string; shortCv?: boolean }[]
  cv: {
    name: string
    title: string
    location: string
    fileName: { full: string; short: string }
    present: string
    headings: {
      summary: string
      skills: string
      experience: string
      education: string
      personalProjects: string
      languages: string
      courses: string
    }
    summary: string
    skillGroups: { label: string; value: string }[]
    personalProjects: CvPersonalProject[]
    /** The one-page CV: its own summary, skills and a compressed job section. */
    short: {
      title: string
      location: string
      summary: string
      skillGroups: { label: string; value: string }[]
      company: string
      experience: { title: string; bullets: string[] }[]
      personalProjects: string[]
      education: string[]
      languages: string
    }
  }
  site: {
    logo: { base: string; accent: string }
    cvButtons: { full: string; short: string }
    nav: { about: string; work: string; gallery: string; experience: string; skills: string; contact: string }
    hero: { titleWhite: string; titlePink: string; subtitle: string; ctaPrimary: string; sticker1: string; sticker2: string }
    skillsStickerText: string
    liveStickerText: string
    projectsSectionTitle: string
    codeOnGithubText: string
    seeGalleryText: string
    gallery: { sectionTitle: string; subtitle: string; captions: string[] }
    projects: Record<Exclude<ShowcaseKey, 'sticker'>, ShowcaseTexts> & {
      sticker: ShowcaseTexts & { cssComment: string; htmlComment: string; reactComment: string }
    }
    skillsSectionTitle: string
    skillGroupLabels: Record<SkillGroupKey, string>
    experienceSectionTitle: string
    present: string
    aboutSectionTitle: string
    aboutText: string
    aboutFacts: { icon: FactIconName; text: string }[]
    personalFacts: { icon: FactIconName; text: string }[]
    educationSectionTitle: string
    coursesLabel: string
    footer: {
      headingBefore: string
      headingAfter: string
      headingHighlight: string
      location: string
      stickyLine1: string
      stickyLine2: string
    }
    footerBottom: string
    common: { scoreLabel: string; bestLabel: string }
    runner: { startHint: string; gameOverText: string; restartHint: string }
    memory: { movesLabel: string; winText: string; playAgainHint: string }
    whack: { startHint: string; timeLabel: string; gameOverText: string; restartHint: string }
    crystal: CrystalTexts
  }
}
