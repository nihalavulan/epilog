/**
 * Settings for one running copy of the Epilog MCP server, read from the
 * environment (deploy/mcp/<env>.env on the server). All values are public:
 * the server never holds a secret key. It reaches data only with the
 * signed-in user's own token, so row level security always applies.
 */
export type McpEnv = 'prod' | 'dev'

export interface McpConfig {
  env: McpEnv
  /** Database schema holding this environment's data. */
  schema: 'public' | 'dev'
  port: number
  /** The address people paste into their AI, for example https://epilog-mcp.flyziyara.com/mcp */
  publicUrl: URL
  supabaseUrl: string
  supabasePublishableKey: string
}

export function readConfig(source: Record<string, string | undefined>): McpConfig {
  const env = source.EPILOG_ENV
  if (env !== 'prod' && env !== 'dev') throw new Error('EPILOG_ENV must be prod or dev')

  const port = Number(source.PORT)
  if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error('PORT must be a port number')

  const publicUrl = new URL(required(source, 'PUBLIC_URL'))
  if (publicUrl.protocol !== 'https:' && publicUrl.hostname !== 'localhost') {
    throw new Error('PUBLIC_URL must use https')
  }

  const supabaseUrl = required(source, 'SUPABASE_URL').replace(/\/+$/, '')
  const supabasePublishableKey = required(source, 'SUPABASE_PUBLISHABLE_KEY')
  if (supabasePublishableKey.startsWith('sb_secret_')) {
    throw new Error('Use the publishable key: the MCP server must never hold a secret key')
  }

  return {
    env,
    schema: env === 'prod' ? 'public' : 'dev',
    port,
    publicUrl,
    supabaseUrl,
    supabasePublishableKey,
  }
}

function required(source: Record<string, string | undefined>, key: string): string {
  const value = source[key]?.trim()
  if (!value) throw new Error(`${key} is missing`)
  return value
}

/** Supabase Auth's OAuth 2.1 server, which issues the tokens this server accepts. */
export function authorizationServer(config: McpConfig): string {
  return `${config.supabaseUrl}/auth/v1`
}
