// Content checks run on every build and dev reload: the two languages must have
// the same structure, every {placeholder} must exist, profile dates must parse.
import type { LocaleData, ProfileData } from './schema.ts'
import { LOCALES, type Locale } from './types.ts'
import { parseMonth, resolveContent } from './resolve.ts'

function kind(v: unknown): string {
  if (Array.isArray(v)) return 'list'
  if (v === null || v === undefined) return 'empty'
  return typeof v === 'object' ? 'object' : typeof v
}

/** Reports every place where `a` and `b` differ in shape (keys, list lengths, value kinds). */
function compareShape(a: unknown, b: unknown, path: string, names: [string, string], errors: string[]) {
  const [ka, kb] = [kind(a), kind(b)]
  if (ka !== kb) {
    errors.push(`${path}: ${names[0]} has ${ka}, ${names[1]} has ${kb}`)
    return
  }
  if (ka === 'list') {
    const [la, lb] = [a as unknown[], b as unknown[]]
    if (la.length !== lb.length) errors.push(`${path}: ${names[0]} has ${la.length} items, ${names[1]} has ${lb.length}`)
    for (let i = 0; i < Math.min(la.length, lb.length); i++) compareShape(la[i], lb[i], `${path}[${i}]`, names, errors)
  } else if (ka === 'object') {
    const [oa, ob] = [a as Record<string, unknown>, b as Record<string, unknown>]
    for (const key of new Set([...Object.keys(oa), ...Object.keys(ob)])) {
      const sub = path ? `${path}.${key}` : key
      if (!(key in oa)) errors.push(`${sub}: missing in ${names[0]}`)
      else if (!(key in ob)) errors.push(`${sub}: missing in ${names[1]}`)
      else compareShape(oa[key], ob[key], sub, names, errors)
    }
  } else if (ka === 'string' && (a as string).trim() === '') {
    errors.push(`${path}: empty text in ${names[0]}`)
  } else if (kb === 'string' && (b as string).trim() === '') {
    errors.push(`${path}: empty text in ${names[1]}`)
  }
}

export function validateContent(profile: ProfileData, locales: Record<Locale, LocaleData>): string[] {
  const errors: string[] = []

  for (const [field, value] of [
    ['birthMonth', profile.birthMonth],
    ['job.start', profile.job?.start],
    ['job.end', profile.job?.end],
  ] as const) {
    if (value === undefined && field === 'job.end') continue
    try {
      parseMonth(String(value))
    } catch (e) {
      errors.push(`profile.yaml → ${field}: ${(e as Error).message}`)
    }
  }
  for (const [key, value] of Object.entries(profile.numbers ?? {})) {
    if (typeof value !== 'number') errors.push(`profile.yaml → numbers.${key}: expected a number, got "${value}"`)
  }

  if (!['auto', 'on', 'off'].includes(profile.winterTheme)) {
    errors.push(`profile.yaml → winterTheme: expected auto, on or off, got "${profile.winterTheme}"`)
  }
  const profileOk = errors.length === 0
  // English is the reference: every other language must mirror en.yaml.
  for (const locale of LOCALES) {
    if (locale !== 'en') compareShape(locales.en, locales[locale], '', ['en.yaml', `${locale}.yaml`], errors)
  }

  // crystal.* extras are matched to the CV lists by position, so the lengths must agree
  const personal = locales.en.cv?.personalProjects?.length ?? 0
  if ((profile.crystal?.projects?.length ?? 0) !== personal) {
    errors.push(`profile.yaml → crystal.projects: ${profile.crystal?.projects?.length ?? 0} entries for ${personal} personal projects in en.yaml → cv.personalProjects`)
  }
  const jobProjects = (locales.en.experience?.projects ?? []).filter((p) => typeof p.title === 'string' || p.title?.site).length
  if ((profile.crystal?.experience?.length ?? 0) !== jobProjects) {
    errors.push(`profile.yaml → crystal.experience: ${profile.crystal?.experience?.length ?? 0} entries for ${jobProjects} projects in en.yaml → experience.projects`)
  }

  for (const locale of LOCALES) {
    const captions = locales[locale].site?.gallery?.captions ?? []
    if (captions.length !== profile.gallery.length) {
      errors.push(`${locale}.yaml → site.gallery.captions: ${captions.length} captions for ${profile.gallery.length} images in profile.yaml`)
    }
    if (!profileOk) continue // date errors would hide the per-locale ones
    try {
      resolveContent(profile, locales[locale], locale)
    } catch (e) {
      errors.push(`${locale}.yaml → ${(e as Error).message}`)
    }
  }

  return errors
}
