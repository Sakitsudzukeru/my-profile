// Renders a resolved CV into a PDF (Node, at build time).
import { readFileSync } from 'node:fs'
import { jsPDF } from 'jspdf'
import type { CvDocument } from '../../src/content/resolve.ts'

const PAGE_WIDTH = 595.28
const PAGE_HEIGHT = 841.89
const MARGIN = 48
const CONTENT_WIDTH = PAGE_WIDTH - MARGIN * 2
type Rgb = readonly [number, number, number]
const WINE: Rgb = [140, 40, 65]
const INK: Rgb = [30, 26, 27]
const DIM: Rgb = [120, 110, 112]
const CAT: Rgb = [140, 40, 63]
const FONT = 'PTSans'

const fontBase64 = (name: string) => readFileSync(new URL(`./fonts/${name}`, import.meta.url)).toString('base64')

// The site's cat logo (64×50 viewBox), as quadratic/line segments from the original SVG.
type Seg = ['L', number, number] | ['Q', number, number, number, number]
const CAT_BODY: { start: [number, number]; segs: Seg[] } = {
  start: [14, 30],
  segs: [
    ['Q', 10, 10, 22, 8], ['L', 20, 2], ['L', 28, 8], ['Q', 32, 6, 36, 8], ['L', 44, 2], ['L', 42, 8],
    ['Q', 54, 10, 50, 30], ['Q', 50, 40, 32, 40], ['Q', 14, 40, 14, 30],
  ],
}
const CAT_TAIL: { start: [number, number]; segs: Seg[] } = {
  start: [50, 28],
  segs: [['Q', 62, 20, 60, 34], ['Q', 56, 38, 48, 34]],
}

/** Converts absolute SVG-style segments into jsPDF's relative `lines` format (quadratics → cubics). */
function toJsPdfLines(shape: { start: [number, number]; segs: Seg[] }): number[][] {
  let [x, y] = shape.start
  return shape.segs.map((seg) => {
    if (seg[0] === 'L') {
      const out = [seg[1] - x, seg[2] - y]
      ;[x, y] = [seg[1], seg[2]]
      return out
    }
    const [, qx, qy, ex, ey] = seg
    const c1 = [(2 / 3) * (qx - x), (2 / 3) * (qy - y)]
    const c2 = [ex - x + (2 / 3) * (qx - ex), ey - y + (2 / 3) * (qy - ey)]
    const out = [...c1, ...c2, ex - x, ey - y]
    ;[x, y] = [ex, ey]
    return out
  })
}

function drawCat(doc: jsPDF, x: number, y: number, width: number) {
  const s = width / 64
  doc.setFillColor(...CAT)
  for (const shape of [CAT_BODY, CAT_TAIL]) {
    doc.lines(toJsPdfLines(shape), x + shape.start[0] * s, y + shape.start[1] * s, [s, s], 'F', true)
  }
  doc.setFillColor(255, 255, 255)
  doc.circle(x + 24 * s, y + 24 * s, 2.4 * s, 'F')
  doc.circle(x + 40 * s, y + 24 * s, 2.4 * s, 'F')
}

export function renderCv(cv: CvDocument): { bytes: Uint8Array; pages: number } {
  const doc = new jsPDF({ unit: 'pt', format: 'a4' })
  doc.addFileToVFS('PTSans-Regular.ttf', fontBase64('PTSans-Regular.ttf'))
  doc.addFont('PTSans-Regular.ttf', FONT, 'normal')
  doc.addFileToVFS('PTSans-Bold.ttf', fontBase64('PTSans-Bold.ttf'))
  doc.addFont('PTSans-Bold.ttf', FONT, 'bold')
  doc.setFont(FONT, 'normal')

  let y = MARGIN
  let pageNum = 1

  function drawChrome() {
    drawCat(doc, MARGIN, 20, 20)
    drawCat(doc, PAGE_WIDTH - MARGIN - 20, PAGE_HEIGHT - 36, 20)
    doc.setFont(FONT, 'normal')
    doc.setFontSize(8)
    doc.setTextColor(...DIM)
    doc.text(String(pageNum), PAGE_WIDTH - MARGIN - 28, PAGE_HEIGHT - 25)
  }

  function ensureSpace(needed: number) {
    if (y + needed <= PAGE_HEIGHT - MARGIN - 44) return
    drawChrome()
    doc.addPage()
    pageNum++
    y = MARGIN + 22
  }

  function countLines(text: string, width: number, size: number) {
    doc.setFont(FONT, 'normal')
    doc.setFontSize(size)
    return (doc.splitTextToSize(text, width) as string[]).length
  }

  function heading(text: string) {
    y += 10
    ensureSpace(24)
    doc.setFont(FONT, 'bold')
    doc.setFontSize(13)
    doc.setTextColor(...WINE)
    doc.text(text, MARGIN, y)
    y += 18
  }

  function subheading(text: string, meta?: string) {
    ensureSpace(16)
    doc.setFont(FONT, 'bold')
    doc.setFontSize(10.5)
    doc.setTextColor(...INK)
    doc.text(text, MARGIN, y)
    if (meta) {
      const textWidth = doc.getTextWidth(text)
      doc.setFont(FONT, 'normal')
      doc.setFontSize(9)
      doc.setTextColor(...DIM)
      doc.text(meta, MARGIN + textWidth + 10, y)
    }
    y += 14
  }

  function paragraph(text: string, opts: { size?: number; color?: Rgb } = {}) {
    doc.setFont(FONT, 'normal')
    doc.setFontSize(opts.size ?? 10)
    doc.setTextColor(...(opts.color ?? INK))
    for (const line of doc.splitTextToSize(text, CONTENT_WIDTH) as string[]) {
      ensureSpace(13)
      doc.text(line, MARGIN, y)
      y += 13
    }
  }

  function bullets(items: string[]) {
    doc.setFont(FONT, 'normal')
    doc.setFontSize(9.5)
    doc.setTextColor(...INK)
    for (const item of items) {
      const lines = doc.splitTextToSize(item, CONTENT_WIDTH - 16) as string[]
      ensureSpace(13 * lines.length)
      doc.text('•', MARGIN + 4, y)
      doc.text(lines, MARGIN + 16, y)
      y += 13 * lines.length
    }
    if (items.length) y += 4
  }

  function projectBlockHeight(proj: { summary?: string; bullets: string[]; techStack?: string }) {
    let h = 16 + 10
    if (proj.summary) h += countLines(proj.summary, CONTENT_WIDTH, 10) * 13
    for (const item of proj.bullets) h += countLines(item, CONTENT_WIDTH - 16, 9.5) * 13
    if (proj.bullets.length) h += 4
    if (proj.techStack) h += countLines(proj.techStack, CONTENT_WIDTH, 8.5) * 13
    return h
  }

  // ── header
  doc.setFont(FONT, 'bold')
  doc.setFontSize(20)
  doc.setTextColor(...INK)
  doc.text(cv.name, MARGIN, y)
  y += 22
  doc.setFont(FONT, 'normal')
  doc.setFontSize(11)
  doc.setTextColor(...WINE)
  doc.text(cv.title, MARGIN, y)
  y += 17
  doc.setFontSize(9)
  doc.setTextColor(...DIM)
  doc.text(cv.location, MARGIN, y)
  y += 14

  const sep = '   ·   '
  const sepWidth = doc.getTextWidth(sep)
  let x = MARGIN
  cv.contacts.forEach((c, i) => {
    const labelWidth = doc.getTextWidth(c.label)
    if (x > MARGIN && x + labelWidth > PAGE_WIDTH - MARGIN) {
      y += 13
      x = MARGIN
    }
    doc.setTextColor(...WINE)
    doc.textWithLink(c.label, x, y, { url: c.url })
    x += labelWidth
    if (i < cv.contacts.length - 1) {
      doc.setTextColor(...DIM)
      doc.text(sep, x, y)
      x += sepWidth
    }
  })
  y += 18

  // ── summary & skills
  heading(cv.headings.summary)
  paragraph(cv.summary)

  heading(cv.headings.skills)
  for (const group of cv.skillGroups) {
    ensureSpace(14)
    paragraph(`${group.label}: ${group.value}`, { size: 9.5 })
  }

  // ── experience
  heading(cv.headings.experience)
  subheading(cv.experience.company)
  doc.setFont(FONT, 'bold')
  doc.setFontSize(10.5)
  doc.setTextColor(...INK)
  doc.text(cv.experience.role, MARGIN, y)
  const roleWidth = doc.getTextWidth(cv.experience.role)
  doc.setFont(FONT, 'normal')
  doc.setFontSize(9)
  doc.setTextColor(...DIM)
  doc.text(cv.experience.period, MARGIN + roleWidth + 10, y)
  y += 13

  for (const proj of cv.experience.projects) {
    ensureSpace(projectBlockHeight(proj))
    subheading(proj.title)
    if (proj.summary) paragraph(proj.summary)
    bullets(proj.bullets)
  }

  // ── education & courses
  heading(cv.headings.education)
  for (const edu of cv.education) {
    ensureSpace(16 + countLines(edu.degree, CONTENT_WIDTH, 9.5) * 13)
    subheading(edu.institution, edu.period)
    paragraph(edu.degree, { size: 9.5 })
  }
  if (cv.courses.length) {
    let h = 13
    for (const item of cv.courses) h += countLines(item, CONTENT_WIDTH - 16, 9.5) * 13
    ensureSpace(h)
    doc.setFont(FONT, 'bold')
    doc.setFontSize(9)
    doc.setTextColor(...INK)
    doc.text(cv.headings.courses, MARGIN, y)
    y += 13
    bullets(cv.courses)
  }

  // ── personal projects
  heading(cv.headings.personalProjects)
  for (const proj of cv.personalProjects) {
    ensureSpace(projectBlockHeight(proj))
    subheading(proj.title, proj.status)
    if (proj.summary) paragraph(proj.summary)
    bullets(proj.bullets)
    paragraph(proj.techStack, { size: 8.5, color: DIM })
    y += 10
  }
  for (const proj of cv.personalHighlights) {
    ensureSpace(26 + countLines(proj.note, CONTENT_WIDTH, 9) * 13)
    subheading(proj.title)
    paragraph(proj.note, { size: 9, color: DIM })
    y += 10
  }
  if (cv.personalOther) paragraph(cv.personalOther, { size: 9, color: DIM })

  // ── languages
  heading(cv.headings.languages)
  paragraph(cv.languagesLine, { size: 9.5 })

  drawChrome()
  return { bytes: new Uint8Array(doc.output('arraybuffer')), pages: pageNum }
}
