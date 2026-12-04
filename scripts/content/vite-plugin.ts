// Vite plugin for /content:
//  • `import x from '…/content/ru.yaml'` → parsed data (content is validated on every load);
//  • dev server: serves fresh PDFs at <base>cv/*.pdf, rebuilt from the YAML on each request;
//  • build: writes the PDFs into dist/cv/ (and fails the build if content is broken).
import { readFileSync } from 'node:fs'
import { parse } from 'yaml'
import type { Plugin } from 'vite'
import { buildCvFiles } from './cvs.ts'
import { CONTENT_DIR, loadContent } from './loader.ts'

export function contentPlugin(): Plugin {
  let base = '/'
  return {
    name: 'profile-content',
    configResolved(config) {
      base = config.base
    },
    load(id) {
      if (!id.endsWith('.yaml')) return null
      if (id.startsWith(CONTENT_DIR)) loadContent() // throws with a readable list of problems
      return `export default ${JSON.stringify(parse(readFileSync(id, 'utf8')))}`
    },
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        const url = decodeURIComponent((req.url ?? '').split('?')[0])
        if (!url.startsWith(`${base}cv/`) || !url.endsWith('.pdf')) return next()
        try {
          const file = buildCvFiles(loadContent()).find((f) => `${base}${f.path}` === url)
          if (!file) return next()
          res.setHeader('Content-Type', 'application/pdf')
          res.end(Buffer.from(file.bytes))
        } catch (e) {
          res.statusCode = 500
          res.setHeader('Content-Type', 'text/plain; charset=utf-8')
          res.end((e as Error).message)
        }
      })
    },
    generateBundle() {
      for (const file of buildCvFiles(loadContent())) {
        this.emitFile({ type: 'asset', fileName: file.path, source: file.bytes })
      }
    },
  }
}
