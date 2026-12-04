// npm run check      → validate /content and render the PDFs in memory (page counts)
// npm run cv         → same, and save the PDFs into ./cv-preview/ to look at them
import { mkdirSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { buildCvFiles } from './cvs.ts'
import { loadContent } from './loader.ts'

const outDir = process.argv[2]

try {
  const files = buildCvFiles(loadContent())
  for (const file of files) {
    if (outDir) {
      const target = join(outDir, file.path)
      mkdirSync(dirname(target), { recursive: true })
      writeFileSync(target, file.bytes)
    }
    console.log(`  ${file.path}  ${file.pages} p.`)
  }
  console.log(outDir ? `✓ content OK, PDFs saved to ${join(outDir, 'cv')}` : '✓ content OK')
} catch (e) {
  console.error((e as Error).message)
  process.exit(1)
}
