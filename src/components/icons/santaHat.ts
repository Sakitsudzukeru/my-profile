// Santa hat in CatIcon's 64×50 coordinates: sits between the ears, tip flops to the right
// and pokes above the viewBox (y < 0), so the host <svg> needs overflow: visible.
export const SANTA_HAT = {
  cone: 'M22 9 Q25 -5 35 -9 Q46 -12 53 -4 Q45 -4 42 8 Z',
  band: { x: 19, y: 5, width: 26, height: 6, rx: 3, transform: 'rotate(-4 32 8)' },
  pompom: { cx: 53, cy: -4, r: 3.4 },
  red: '#d93a4e',
  fur: '#fff',
  furEdge: 'rgba(21, 6, 9, 0.28)',
}

/** The hat as an SVG fragment, for places that build SVG strings (e.g. canvas sprites). */
export function santaHatSvg(): string {
  const { cone, band, pompom, red, fur, furEdge } = SANTA_HAT
  return `<path d="${cone}" fill="${red}"/>
    <rect x="${band.x}" y="${band.y}" width="${band.width}" height="${band.height}" rx="${band.rx}" transform="${band.transform}" fill="${fur}" stroke="${furEdge}" stroke-width="0.7"/>
    <circle cx="${pompom.cx}" cy="${pompom.cy}" r="${pompom.r}" fill="${fur}"/>`
}
