import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { parseAppEnv } from '../src/config/environmentRules.ts'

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
