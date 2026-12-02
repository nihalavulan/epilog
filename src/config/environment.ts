/**
 * Which copy of Epilog this is. Set at build time by deploy/deploy.sh
 * (VITE_APP_ENV=prod or dev). Running `npm run dev` on your Mac gives 'local'.
 */
import { parseAppEnv, type AppEnv } from './environmentRules.ts'

export type { AppEnv }
export const appEnv: AppEnv = parseAppEnv(import.meta.env.VITE_APP_ENV, import.meta.env.DEV)
