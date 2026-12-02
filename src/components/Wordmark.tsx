import wordmarkUrl from '../../design/logo/kit/wordmark/epilog-wordmark-color.svg'
import { brand } from '../config/brand.ts'

/** The Switch wordmark from the logo kit, for light backgrounds. */
export function Wordmark({ className }: { className?: string }) {
  return <img src={wordmarkUrl} alt={brand.appName} className={className} />
}
