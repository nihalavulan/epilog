/** Which copy of Epilog this is: the live site, the dev site, or `npm run dev` on a Mac. */
export type AppEnv = 'prod' | 'dev' | 'local'

/** Database schema holding each environment's data (both live in one Supabase project). */
export type DbSchema = 'public' | 'dev'

export function parseAppEnv(value: string | undefined, isDevServer: boolean): AppEnv {
  if (value === 'prod' || value === 'dev' || value === 'local') return value
  return isDevServer ? 'local' : 'prod'
}

/** Prod keeps its data in `public`. Dev and local share the `dev` schema, so real prod data is never touched while building. */
export function dbSchemaFor(env: AppEnv): DbSchema {
  return env === 'prod' ? 'public' : 'dev'
}

/** The MCP address people paste into their AI app. Local builds use dev, like their data. */
export function mcpUrlFor(env: AppEnv): string {
  return env === 'prod' ? 'https://epilog-mcp.flyziyara.com/mcp' : 'https://dev-epilog-mcp.flyziyara.com/mcp'
}
