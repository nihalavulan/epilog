import colorUrl from '../../design/logo/kit/wordmark/epilog-wordmark-color.svg'
import whiteUrl from '../../design/logo/kit/wordmark/epilog-wordmark-white.svg'
import { brand } from '../config/brand.ts'

/** The Switch wordmark from the logo kit: colour for light backgrounds, white for the dusk wash. */
export function Wordmark({ className, tone = 'color' }: { className?: string; tone?: 'color' | 'white' }) {
  return <img src={tone === 'white' ? whiteUrl : colorUrl} alt={brand.appName} className={className} />
}
