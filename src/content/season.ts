// Winter theme (snow + cats in Santa hats): on in Dec–Feb by default.
// profile.yaml → winterTheme overrides it; `?winter=on|off` in the URL overrides both (handy for previewing).
import profileYaml from '../../content/profile.yaml'
import type { ProfileData } from './schema'

const WINTER_MONTHS = [11, 0, 1] // Dec, Jan, Feb

function mode(): ProfileData['winterTheme'] {
  const fromUrl = new URLSearchParams(window.location.search).get('winter')
  if (fromUrl === 'on' || fromUrl === 'off') return fromUrl
  return (profileYaml as ProfileData).winterTheme
}

const current = mode()
export const isWinter = current === 'on' || (current === 'auto' && WINTER_MONTHS.includes(new Date().getMonth()))
