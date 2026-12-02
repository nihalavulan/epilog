import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { dbSchemaFor, mcpUrlFor, parseAppEnv } from '../src/config/environmentRules.ts'

describe('dbSchemaFor', () => {
  it('keeps prod data in public and everything else in dev', () => {
    assert.equal(dbSchemaFor('prod'), 'public')
    assert.equal(dbSchemaFor('dev'), 'dev')
    assert.equal(dbSchemaFor('local'), 'dev')
  })
})

describe('parseAppEnv', () => {
  it('uses the value the deploy script set', () => {
    assert.equal(parseAppEnv('prod', false), 'prod')
    assert.equal(parseAppEnv('dev', false), 'dev')
  })

  it('falls back to local on the dev server and prod in a build', () => {
    assert.equal(parseAppEnv(undefined, true), 'local')
    assert.equal(parseAppEnv(undefined, false), 'prod')
  })

  it('treats an unknown value like no value', () => {
    assert.equal(parseAppEnv('staging', false), 'prod')
    assert.equal(parseAppEnv('', true), 'local')
  })
})

describe('mcpUrlFor', () => {
  it('gives prod its own MCP address and points dev and local at dev', () => {
    assert.equal(mcpUrlFor('prod'), 'https://epilog-mcp.flyziyara.com/mcp')
    assert.equal(mcpUrlFor('dev'), 'https://dev-epilog-mcp.flyziyara.com/mcp')
    assert.equal(mcpUrlFor('local'), 'https://dev-epilog-mcp.flyziyara.com/mcp')
  })
})
