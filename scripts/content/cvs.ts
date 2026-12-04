// Builds all PDF resumes (every language × full/short) from the loaded content.
import { cvPath, resolveContent } from '../../src/content/resolve.ts'
import { LOCALES } from '../../src/content/types.ts'
import { ContentError, type LoadedContent } from './loader.ts'
import { renderCv } from './pdf.ts'

export interface CvFile {
  path: string
  bytes: Uint8Array
  pages: number
}

export function buildCvFiles({ profile, locales }: LoadedContent, today = new Date()): CvFile[] {
  const files: CvFile[] = []
  const problems: string[] = []
  for (const locale of LOCALES) {
    const { cv } = resolveContent(profile, locales[locale], locale, today)
    for (const doc of [cv.full, cv.short]) {
      const { bytes, pages } = renderCv(doc)
      if (pages > doc.maxPages) {
        problems.push(`${doc.kind} CV (${locale}) has ${pages} pages, limit is ${doc.maxPages} (profile.yaml → cvMaxPages)`)
      }
      files.push({ path: cvPath(locale, doc.kind), bytes, pages })
    }
  }
  if (problems.length) throw new ContentError(problems)
  return files
}
