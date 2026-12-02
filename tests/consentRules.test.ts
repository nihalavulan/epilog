import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { isConsentPath, readAuthorizationId, redirectHost, safeRedirect } from '../src/features/connect/consentRules.ts'

describe('consent page', () => {
  it('matches the authorization path set in Supabase', () => {
    assert.equal(isConsentPath('/oauth/consent'), true)
    assert.equal(isConsentPath('/oauth/consent/'), true)
    assert.equal(isConsentPath('/'), false)
  })

  it('reads a well-formed authorization_id only', () => {
    assert.equal(readAuthorizationId('https://e.example/oauth/consent?authorization_id=abc-123_X'), 'abc-123_X')
    assert.equal(readAuthorizationId('https://e.example/oauth/consent'), null)
    assert.equal(readAuthorizationId('https://e.example/oauth/consent?authorization_id=%3Cscript%3E'), null)
  })

  it('only returns to web addresses', () => {
    assert.equal(safeRedirect('https://claude.ai/api/mcp/auth_callback?code=x&state=y'), 'https://claude.ai/api/mcp/auth_callback?code=x&state=y')
    assert.equal(safeRedirect('http://localhost:6274/callback?code=x'), 'http://localhost:6274/callback?code=x')
    assert.equal(safeRedirect('javascript:alert(1)'), null)
    assert.equal(safeRedirect('http://evil.example/callback'), null)
    assert.equal(safeRedirect('not a url'), null)
  })

  it('shows the AI app host', () => {
    assert.equal(redirectHost('https://claude.ai/api/mcp/auth_callback'), 'claude.ai')
    assert.equal(redirectHost('nope'), null)
  })
})
