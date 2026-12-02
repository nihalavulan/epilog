/**
 * Brand values for the app. The name, tagline, domain and colours come from
 * the logo kit's brand.json (the single source of truth): change them there.
 */
import brandFile from '../../design/logo/kit/brand.json' with { type: 'json' }

export const brand = {
  appName: brandFile.name,
  tagline: brandFile.tagline,
  domain: brandFile.domain,
  colors: brandFile.colors,
} as const

/** CSS variables injected into :root by vite.config.ts, used by src/index.css. */
export function brandCssVariables(): string {
  const c = brand.colors
  return [
    `--brand-indigo:${c.indigo}`,
    `--brand-indigo-light:${c.indigoLight}`,
    `--brand-ink:${c.ink}`,
    `--brand-paper:${c.paper}`,
  ].join(';')
}
