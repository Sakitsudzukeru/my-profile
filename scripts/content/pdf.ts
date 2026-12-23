// Renders a resolved CV into a PDF (Node, at build time).
import { readFileSync } from 'node:fs'
import { jsPDF } from 'jspdf'
import type { CvDocument } from '../../src/content/resolve.ts'

const PAGE_WIDTH = 595.28
const PAGE_HEIGHT = 841.89
const MARGIN = 48
const CONTENT_WIDTH = PAGE_WIDTH - MARGIN * 2
type Rgb = readonly [number, number, number]
const INK: Rgb = [30, 26, 27]
const DIM: Rgb = [120, 110, 112]
const FONT = 'PTSans'

const fontBase64 = (name: string) => readFileSync(new URL(`./fonts/${name}`, import.meta.url)).toString('base64')

export function renderCv(source: CvDocument): { bytes: Uint8Array; pages: number } {
  // PT Sans has no arrow glyph: "actual → history" would print with a gap
  const cv: CvDocument = JSON.parse(JSON.stringify(source).replaceAll('→', '->'))
  const doc = new jsPDF({ unit: 'pt', format: 'a4' })
  doc.addFileToVFS('PTSans-Regular.ttf', fontBase64('PTSans-Regular.ttf'))
  doc.addFont('PTSans-Regular.ttf', FONT, 'normal')
  doc.addFileToVFS('PTSans-Bold.ttf', fontBase64('PTSans-Bold.ttf'))
  doc.addFont('PTSans-Bold.ttf', FONT, 'bold')
  doc.setFont(FONT, 'normal')
  if (cv.kind === 'short') return renderShort(doc, cv)

  let y = MARGIN
  let pageNum = 1

  function drawChrome() {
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
    doc.setTextColor(...INK)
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
  doc.setTextColor(...INK)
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
    doc.setTextColor(...INK)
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

// ── the one-page CV: tighter margins and type, skills as labelled points, ruled section headings
function renderShort(doc: jsPDF, cv: CvDocument): { bytes: Uint8Array; pages: number } {
  const M = 34
  const W = PAGE_WIDTH - M * 2
  const BODY = 9
  const LH = 11.1
  const RULE: Rgb = [200, 194, 197]
  let y = M + 16
  let pages = 1

  const font = (style: 'normal' | 'bold', size: number, color: Rgb = INK) => {
    doc.setFont(FONT, style)
    doc.setFontSize(size)
    doc.setTextColor(...color)
  }
  const room = (h: number) => {
    if (y + h <= PAGE_HEIGHT - M) return
    doc.addPage()
    pages++
    y = M + 10
  }
  // greedy wrap where the first line is narrower (it starts after a bold label)
  const wrapAfter = (text: string, first: number, rest: number): string[] => {
    const words = text.split(/ +/) // only ordinary spaces: "1 000+" keeps its no-break space
    const lines: string[] = []
    let line = ''
    for (const w of words) {
      const next = line ? `${line} ${w}` : w
      if (line && doc.getTextWidth(next) > (lines.length ? rest : first)) {
        lines.push(line)
        line = w
      } else line = next
    }
    if (line) lines.push(line)
    return lines
  }
  const heading = (text: string) => {
    y += 7
    room(26)
    font('bold', 11)
    doc.text(text.toUpperCase(), M, y)
    y += 4
    doc.setDrawColor(...RULE)
    doc.setLineWidth(0.6)
    doc.line(M, y, M + W, y)
    y += LH + 1
  }
  const point = (text: string, label?: string) => {
    const x = M + 12
    font('bold', BODY)
    const lw = label ? doc.getTextWidth(`${label}: `) : 0
    font('normal', BODY)
    const lines = wrapAfter(text, W - 12 - lw, W - 12)
    room(lines.length * LH)
    doc.text('•', M + 3, y)
    if (label) {
      font('bold', BODY)
      doc.text(`${label}:`, x, y)
      font('normal', BODY)
    }
    lines.forEach((line, i) => doc.text(line, i === 0 ? x + lw : x, y + i * LH))
    y += lines.length * LH
  }
  const paragraph = (text: string) => {
    font('normal', BODY)
    for (const line of doc.splitTextToSize(text, W) as string[]) {
      room(LH)
      doc.text(line, M, y)
      y += LH
    }
  }

  // header
  font('bold', 22)
  doc.text(cv.name, M, y)
  y += 19
  font('bold', 11)
  doc.text(cv.title, M, y)
  y += 14
  const [email, ...others] = cv.contacts
  font('normal', BODY, DIM)
  // the email ends the location line when it fits, otherwise it leads the line of links
  const loc = `${cv.location} · `
  const emailFits = doc.getTextWidth(loc + email.label) <= W
  if (emailFits) {
    doc.text(loc, M, y)
    doc.textWithLink(email.label, M + doc.getTextWidth(loc), y, { url: email.url })
  } else doc.text(cv.location, M, y)
  y += LH
  const links = emailFits ? others : cv.contacts
  let x = M
  links.forEach((l, i) => {
    const label = i < links.length - 1 ? `${l.label} · ` : l.label
    doc.textWithLink(l.label, x, y, { url: l.url })
    x += doc.getTextWidth(label)
    if (i < links.length - 1) doc.text(' · ', x - doc.getTextWidth(' · '), y)
  })
  y += LH

  heading(cv.headings.summary)
  paragraph(cv.summary)

  heading(cv.headings.skills)
  for (const g of cv.skillGroups) point(g.value, g.label)

  heading(cv.headings.experience)
  room(LH * 2)
  font('bold', BODY)
  doc.text(cv.experience.role, M, y)
  const rw = doc.getTextWidth(cv.experience.role)
  font('normal', BODY, DIM)
  doc.text(` — ${cv.experience.company} · ${cv.experience.period}`, M + rw, y)
  y += LH + 2
  for (const proj of cv.experience.projects) {
    room(LH * 2)
    font('bold', BODY)
    for (const line of doc.splitTextToSize(proj.title, W) as string[]) {
      doc.text(line, M, y)
      y += LH
    }
    for (const b of proj.bullets) point(b)
    y += 2
  }

  heading(cv.headings.personalProjects)
  for (const line of cv.personalLines ?? []) point(line)

  heading(cv.headings.education)
  for (const line of cv.educationLines ?? []) point(line)

  heading(cv.headings.languages)
  paragraph(cv.languagesLine)

  return { bytes: new Uint8Array(doc.output('arraybuffer')), pages }
}
