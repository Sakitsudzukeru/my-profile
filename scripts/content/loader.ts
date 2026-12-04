// Reads /content/*.yaml from disk and validates it. Used by the Vite plugin and the CLI.
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { parse } from 'yaml'
import type { LocaleData, ProfileData } from '../../src/content/schema.ts'
import { LOCALES, type Locale } from '../../src/content/types.ts'
import { validateContent } from '../../src/content/validate.ts'

export const CONTENT_DIR = fileURLToPath(new URL('../../content/', import.meta.url))

export interface LoadedContent {
  profile: ProfileData
  locales: Record<Locale, LocaleData>
}

export class ContentError extends Error {
  readonly problems: string[]
  constructor(problems: string[]) {
    super(`Content check failed:\n${problems.map((p) => `  • ${p}`).join('\n')}`)
    this.problems = problems
  }
}

function readYaml<T>(name: string): T {
  const file = `${CONTENT_DIR}${name}`
  try {
    return parse(readFileSync(file, 'utf8')) as T
  } catch (e) {
    throw new ContentError([`${name}: ${(e as Error).message}`])
  }
}

export function loadContent(): LoadedContent {
  const content: LoadedContent = {
    profile: readYaml<ProfileData>('profile.yaml'),
    locales: Object.fromEntries(LOCALES.map((l) => [l, readYaml<LocaleData>(`${l}.yaml`)])) as Record<Locale, LocaleData>,
  }
  const problems = validateContent(content.profile, content.locales)
  if (problems.length) throw new ContentError(problems)
  return content
}
