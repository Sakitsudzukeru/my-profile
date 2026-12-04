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
  techStack: string
}

export interface LocaleData {
  status: { eyebrow: string; location: string; formats: string; seeking: string }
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
    short: { personalHighlights: { title: string; note: string }[]; personalOther: string }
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
  }
}
