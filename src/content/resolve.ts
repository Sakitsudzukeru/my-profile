// Turns the raw YAML data into ready-to-render content: fills {placeholders},
// computes dates/ages, and splits shared items into site and PDF versions.
import type { CvPersonalProject, LocaleData, ProfileData, Target, Variant } from './schema.ts'
import type { EducationItem, Locale, TimelineItem } from './types.ts'

export interface CvDocument {
  kind: 'full' | 'short'
  fileName: string
  maxPages: number
  name: string
  title: string
  location: string
  contacts: { label: string; url: string }[]
  headings: LocaleData['cv']['headings']
  summary: string
  skillGroups: { label: string; value: string }[]
  experience: {
    company: string
    role: string
    period: string
    projects: { title: string; summary?: string; bullets: string[] }[]
  }
  education: { institution: string; degree: string; period: string }[]
  courses: string[]
  personalProjects: CvPersonalProject[]
  personalHighlights: { title: string; note: string }[]
  personalOther?: string
  /** One-page CV: personal projects and education as single lines. */
  personalLines?: string[]
  educationLines?: string[]
  languagesLine: string
}

export interface ResolvedContent {
  texts: LocaleData
  timeline: TimelineItem[]
  education: EducationItem[]
  courses: string[]
  cv: { full: CvDocument; short: CvDocument }
}

const PLURAL_UNITS: Record<Locale, Partial<Record<Intl.LDMLPluralRule, string>>> = {
  ru: { one: 'год', few: 'года', many: 'лет', other: 'года' },
  sr: { one: 'godina', few: 'godine', other: 'godina' },
  en: { one: 'year', other: 'years' },
}

function yearsWord(locale: Locale, n: number): string {
  const units = PLURAL_UNITS[locale]
  return units[new Intl.PluralRules(locale).select(n)] ?? units.other!
}

/** "2022-04" → { y: 2022, m: 4 } */
export function parseMonth(value: string): { y: number; m: number } {
  const match = /^(\d{4})-(\d{2})$/.exec(value)
  const m = Number(match?.[2])
  if (!match || m < 1 || m > 12) throw new Error(`expected "YYYY-MM", got "${value}"`)
  return { y: Number(match[1]), m }
}

function fullYearsBetween(from: string, to: Date): number {
  const start = parseMonth(from)
  const months = (to.getFullYear() - start.y) * 12 + (to.getMonth() + 1 - start.m)
  return Math.floor(months / 12)
}

/** Whole months from "YYYY-MM" to `to`, rounded down to half a year: 55 months → 4.5. */
function halfYearsBetween(from: string, to: Date): number {
  const start = parseMonth(from)
  const months = (to.getFullYear() - start.y) * 12 + (to.getMonth() + 1 - start.m)
  return Math.floor(months / 6) / 2
}

function jobEnd(profile: ProfileData, today: Date): Date {
  if (!profile.job.end) return today
  const { y, m } = parseMonth(profile.job.end)
  return new Date(y, m - 1, 1)
}

function formatMonth(value: string, style: 'numeric' | 'short', locale: Locale): string {
  const { y, m } = parseMonth(value)
  if (style === 'numeric') return `${String(m).padStart(2, '0')}.${y}`
  return new Intl.DateTimeFormat(locale, { month: 'short', year: 'numeric' }).format(new Date(y, m - 1, 1))
}

function formatPeriod(profile: ProfileData, style: 'numeric' | 'short', locale: Locale, present: string, dash: string) {
  const start = formatMonth(profile.job.start, style, locale)
  const end = profile.job.end ? formatMonth(profile.job.end, style, locale) : present
  return `${start} ${dash} ${end}`
}

function buildVars(profile: ProfileData, data: LocaleData, locale: Locale, today: Date): Record<string, string> {
  const years = halfYearsBetween(profile.job.start, jobEnd(profile, today))
  const yearsNumber = new Intl.NumberFormat(locale, { maximumFractionDigits: 1 }).format(years)
  const age = fullYearsBetween(profile.birthMonth, today)
  const vars: Record<string, string> = {
    years: yearsNumber,
    yearsText: `${yearsNumber} ${yearsWord(locale, years)}`,
    age: String(age),
    ageText: `${age} ${yearsWord(locale, age)}`,
    languages: data.languages.map((l) => `${l.name} — ${l.level}`).join(', '),
  }
  const numberFormat = new Intl.NumberFormat(locale)
  for (const [key, value] of Object.entries(profile.numbers)) vars[`n.${key}`] = `${numberFormat.format(value)}+`
  for (const [key, value] of Object.entries(data.status)) vars[`status.${key}`] = value
  return vars
}

const PLACEHOLDER = /\{([a-zA-Z][\w.]*)\}/g

/** Deep-copies `value`, replacing {placeholders} in every string. Throws on unknown names. */
function fillDeep<T>(value: T, vars: Record<string, string>, path = ''): T {
  if (typeof value === 'string') {
    return value.replace(PLACEHOLDER, (_, name: string) => {
      if (!(name in vars)) throw new Error(`${path}: unknown placeholder {${name}}`)
      return vars[name]
    }) as T
  }
  if (Array.isArray(value)) return value.map((item, i) => fillDeep(item, vars, `${path}[${i}]`)) as T
  if (value && typeof value === 'object') {
    return Object.fromEntries(
      Object.entries(value).map(([k, v]) => [k, fillDeep(v, vars, path ? `${path}.${k}` : k)]),
    ) as T
  }
  return value
}

export function pick(v: Variant | undefined, target: Target): string | undefined {
  if (v === undefined || typeof v === 'string') return v
  return v[target]
}

function pickAll(items: Variant[], target: Target): string[] {
  return items.map((item) => pick(item, target)).filter((s): s is string => s !== undefined)
}

function contactLabel(url: string): string {
  return url.replace(/^https?:\/\//, '').replace(/^www\./, '').replace(/\/$/, '')
}

const capitalize = (s: string) => s.charAt(0).toLocaleUpperCase() + s.slice(1)

export function resolveContent(profile: ProfileData, raw: LocaleData, locale: Locale, today = new Date()): ResolvedContent {
  const texts = fillDeep(raw, buildVars(profile, raw, locale, today))
  const exp = texts.experience

  const timeline: TimelineItem[] = [
    {
      when: formatPeriod(profile, 'numeric', locale, texts.site.present, '—'),
      title: pick(exp.role, 'site') ?? '',
      company: pick(exp.company, 'site') ?? '',
      description: pick(exp.description, 'site') ?? '',
      highlights: exp.projects
        .filter((p) => pick(p.title, 'site') !== undefined)
        .map((p) => ({ label: pick(p.title, 'site')!, bullets: pickAll(p.bullets, 'site') })),
    },
  ]

  const education: EducationItem[] = texts.education.map((e) => ({
    institution: e.institution,
    degree: pick(e.degree, 'site') ?? '',
    credential: e.credential,
    period: pick(e.period, 'site') ?? '',
    note: e.note,
  }))

  const { contacts } = profile
  const cvBase: Omit<CvDocument, 'kind' | 'fileName' | 'maxPages' | 'courses' | 'personalProjects' | 'personalHighlights' | 'personalOther'> = {
    name: texts.cv.name,
    title: texts.cv.title,
    location: texts.cv.location,
    contacts: [
      { label: contacts.email, url: `mailto:${contacts.email}` },
      ...[contacts.github, contacts.linkedin, contacts.site].map((url) => ({ label: contactLabel(url), url })),
    ],
    headings: texts.cv.headings,
    summary: texts.cv.summary,
    skillGroups: texts.cv.skillGroups,
    experience: {
      company: pick(exp.company, 'cv') ?? '',
      role: pick(exp.role, 'cv') ?? '',
      period: formatPeriod(profile, locale === 'en' ? 'short' : 'numeric', locale, texts.cv.present, '–'),
      projects: exp.projects
        .filter((p) => pick(p.title, 'cv') !== undefined)
        .map((p) => ({ title: pick(p.title, 'cv')!, summary: pick(p.summary, 'cv'), bullets: pickAll(p.bullets, 'cv') })),
    },
    education: texts.education.map((e) => ({
      institution: e.institution,
      degree: pick(e.degree, 'cv') ?? '',
      period: pick(e.period, 'cv') ?? '',
    })),
    languagesLine: texts.languages.map((l) => `${capitalize(l.name)} – ${l.level}`).join(' · '),
  }

  return {
    texts,
    timeline,
    education,
    courses: texts.courses.map((c) => c.text),
    cv: {
      full: {
        ...cvBase,
        kind: 'full',
        fileName: texts.cv.fileName.full,
        maxPages: profile.cvMaxPages.full,
        courses: texts.courses.map((c) => c.text),
        personalProjects: texts.cv.personalProjects,
        personalHighlights: [],
      },
      short: {
        ...cvBase,
        kind: 'short',
        fileName: texts.cv.fileName.short,
        maxPages: profile.cvMaxPages.short,
        title: texts.cv.short.title,
        location: texts.cv.short.location,
        summary: texts.cv.short.summary,
        skillGroups: texts.cv.short.skillGroups,
        experience: { ...cvBase.experience, company: texts.cv.short.company, projects: texts.cv.short.experience },
        courses: [], // the one-page CV leaves courses to the full one
        personalProjects: [],
        personalHighlights: [],
        personalLines: texts.cv.short.personalProjects,
        educationLines: texts.cv.short.education,
        languagesLine: texts.cv.short.languages,
      },
    },
  }
}

/** Where the pre-built PDF is served, relative to the site base URL. */
export function cvPath(locale: Locale, kind: CvDocument['kind']): string {
  return `cv/Elena_Duka_CV${kind === 'short' ? '_short' : ''}_${locale}.pdf`
}
