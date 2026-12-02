/**
 * Which copy of Epilog this is. Set at build time by deploy/deploy.sh
 * (VITE_APP_ENV=prod or dev). Running `npm run dev` on your Mac gives 'local'.
 */
import { dbSchemaFor, mcpUrlFor, parseAppEnv, type AppEnv, type DbSchema } from './environmentRules.ts'

export type { AppEnv, DbSchema }
export const appEnv: AppEnv = parseAppEnv(import.meta.env.VITE_APP_ENV, import.meta.env.DEV)
export const dbSchema: DbSchema = dbSchemaFor(appEnv)
export const mcpUrl: string = mcpUrlFor(appEnv)
