import { appEnv } from '../config/environment.ts'
import { envText } from '../config/labels.ts'

/** A small label on non-production copies, so dev and local are never mistaken for the real app. */
export function EnvironmentBadge() {
  if (appEnv === 'prod') return null
  return (
    <div
      role="status"
      className="fixed bottom-3 left-3 z-50 rounded-full bg-ink px-3 py-1 text-xs font-medium text-white shadow-lg"
    >
      {envText[appEnv]}
    </div>
  )
}
