import { appEnv } from '../config/environment.ts'
import { envText } from '../config/labels.ts'

/** A small label on non-production copies, so dev and local are never mistaken for the real app. */
export function EnvironmentBadge() {
  if (appEnv === 'prod') return null
  return (
    <div
      role="status"
      className="fixed top-3 right-3 z-50 rounded-md bg-ink px-2.5 py-1 font-mono text-xs text-paper"
    >
      {envText[appEnv]}
    </div>
  )
}
