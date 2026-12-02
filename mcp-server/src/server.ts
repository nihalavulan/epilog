/**
 * Epilog MCP server: a remote MCP endpoint (Streamable HTTP) that AI apps like
 * Claude connect to once, as a custom connector.
 *
 * Sign-in: Supabase Auth's OAuth 2.1 server. This server only checks tokens
 * (it is the "resource server"): it tells AI apps where to sign in
 * (/.well-known/oauth-protected-resource), and accepts only tokens that
 * Supabase signed for an approved AI app (they carry a client_id). Every
 * database call then runs with that token, so row level security applies.
 */
import express, { type NextFunction, type Request, type Response } from 'express'
import { InvalidTokenError } from '@modelcontextprotocol/sdk/server/auth/errors.js'
import { requireBearerAuth } from '@modelcontextprotocol/sdk/server/auth/middleware/bearerAuth.js'
import type { OAuthTokenVerifier } from '@modelcontextprotocol/sdk/server/auth/provider.js'
import { getOAuthProtectedResourceMetadataUrl } from '@modelcontextprotocol/sdk/server/auth/router.js'
import { hostHeaderValidation } from '@modelcontextprotocol/sdk/server/middleware/hostHeaderValidation.js'
import { StreamableHTTPServerTransport } from '@modelcontextprotocol/sdk/server/streamableHttp.js'
import { createClient } from '@supabase/supabase-js'
import { authorizationServer, readConfig } from './config.ts'
import { createEpilogServer } from './tools.ts'

const config = readConfig(process.env)
const noSession = { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false }

// Only used to check token signatures against the project's public keys (JWKS).
const verifyClient = createClient(config.supabaseUrl, config.supabasePublishableKey, { auth: noSession })

const verifier: OAuthTokenVerifier = {
  async verifyAccessToken(token) {
    const result = await verifyClient.auth.getClaims(token).catch(() => null)
    const data = result && !result.error ? result.data : null
    if (!data) throw new InvalidTokenError('The access token is not valid. Sign in again.')
    const claims = data.claims as Record<string, unknown>
    if (claims.role !== 'authenticated' || typeof claims.sub !== 'string') {
      throw new InvalidTokenError('The access token is not for a signed-in Epilog user.')
    }
    // Only tokens issued to an approved AI app (OAuth client) are accepted here,
    // so everything saved through this server is marked as saved by an AI.
    if (typeof claims.client_id !== 'string' || !claims.client_id) {
      throw new InvalidTokenError('Connect Epilog through your AI app to use this server.')
    }
    return {
      token,
      clientId: claims.client_id,
      scopes: typeof claims.scope === 'string' ? claims.scope.split(' ').filter(Boolean) : [],
      expiresAt: typeof claims.exp === 'number' ? claims.exp : undefined,
      extra: { userId: claims.sub },
    }
  },
}

/** A Supabase client that acts as the signed-in user, in this environment's schema. */
function userClient(token: string) {
  return createClient(config.supabaseUrl, config.supabasePublishableKey, {
    auth: noSession,
    db: { schema: config.schema },
    global: { headers: { Authorization: `Bearer ${token}` } },
  })
}

const resourceMetadataUrl = getOAuthProtectedResourceMetadataUrl(config.publicUrl)
const protectedResource = {
  resource: config.publicUrl.href,
  authorization_servers: [authorizationServer(config)],
  bearer_methods_supported: ['header'],
  resource_name: config.env === 'dev' ? 'Epilog (dev)' : 'Epilog',
}

const app = express()
app.disable('x-powered-by')
app.set('trust proxy', 'loopback')
// Answer only for this server's own address (protects against DNS rebinding).
app.use(hostHeaderValidation([config.publicUrl.hostname, 'localhost', '127.0.0.1']))

app.get('/healthz', (_req, res) => {
  res.json({ ok: true, env: config.env })
})

// Tells AI apps which sign-in server issues tokens for this MCP server (RFC 9728).
const metadataPath = new URL(resourceMetadataUrl).pathname
for (const path of new Set([metadataPath, '/.well-known/oauth-protected-resource'])) {
  app.get(path, (_req, res) => {
    res.set('Cache-Control', 'public, max-age=3600')
    res.json(protectedResource)
  })
}

const mcpPath = config.publicUrl.pathname
const requireToken = requireBearerAuth({ verifier, resourceMetadataUrl })

function logTool(userId: string) {
  // Never log what the user wrote: only which tool ran and how it ended.
  return (tool: string, outcome: string) =>
    console.log(`${new Date().toISOString()} ${config.env} user=${userId.slice(0, 8)} ${tool} ${outcome}`)
}

app.post(mcpPath, requireToken, express.json({ limit: '256kb' }), async (req: Request, res: Response) => {
  const auth = req.auth!
  const server = createEpilogServer(config, userClient(auth.token), logTool(String(auth.extra?.userId ?? '')))
  // Stateless: each request is complete on its own, so restarts never break a chat.
  const transport = new StreamableHTTPServerTransport({ sessionIdGenerator: undefined, enableJsonResponse: true })
  res.on('close', () => {
    void transport.close()
    void server.close()
  })
  try {
    await server.connect(transport)
    await transport.handleRequest(req, res, req.body)
  } catch (error) {
    console.error('MCP request failed:', error instanceof Error ? error.message : error)
    if (!res.headersSent) {
      res.status(500).json({ jsonrpc: '2.0', error: { code: -32603, message: 'Internal server error' }, id: null })
    }
  }
})

// Stateless server: no event stream to open and no session to end.
app.all(mcpPath, (_req, res) => {
  res.status(405).set('Allow', 'POST').json({
    jsonrpc: '2.0',
    error: { code: -32000, message: 'Method not allowed. Use POST.' },
    id: null,
  })
})

app.use((error: unknown, _req: Request, res: Response, _next: NextFunction) => {
  console.error('Request failed:', error instanceof Error ? error.message : error)
  if (!res.headersSent) res.status(400).json({ error: 'Bad request' })
})

app.listen(config.port, '127.0.0.1', () => {
  console.log(`Epilog MCP (${config.env}, schema ${config.schema}) listening on 127.0.0.1:${config.port} for ${config.publicUrl.href}`)
})
