import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { createNonce, initialsFor, readAuthError, readProfileMeta, sha256Hex, withoutAuthParams } from '../src/features/auth/authRules.ts'

describe('nonce', () => {
  it('is random 64-character hex by default', () => {
    const a = createNonce()
    assert.match(a, /^[0-9a-f]{64}$/)
    assert.notEqual(a, createNonce())
  })

  it('hashes to lowercase SHA-256 hex', async () => {
    assert.equal(await sha256Hex('abc'), 'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad')
  })
})

const BASE = 'http://localhost:3000/'

describe('readAuthError', () => {
  it('returns nothing for a normal visit or a successful return', () => {
    assert.equal(readAuthError(BASE), null)
    assert.equal(readAuthError(`${BASE}?code=abc123`), null)
  })

  it('reads an error from the query or the #fragment', () => {
    assert.equal(readAuthError(`${BASE}?error=server_error&error_description=Unable+to+exchange`), 'Unable to exchange')
    assert.equal(readAuthError(`${BASE}#error=invalid_request`), 'invalid_request')
  })

  it('treats cancelling Google as no error', () => {
    assert.equal(readAuthError(`${BASE}?error=access_denied&error_description=denied`), null)
  })
})

describe('withoutAuthParams', () => {
  it('removes sign-in parameters but keeps the rest', () => {
    assert.equal(withoutAuthParams(`${BASE}?code=abc&tab=chapters`), `${BASE}?tab=chapters`)
    assert.equal(withoutAuthParams(`${BASE}?error=x&error_description=y`), BASE)
  })

  it('drops a token #fragment but keeps an ordinary one', () => {
    assert.equal(withoutAuthParams(`${BASE}#access_token=t&refresh_token=r`), BASE)
    assert.equal(withoutAuthParams(`${BASE}#about`), `${BASE}#about`)
  })
})

describe('avatar', () => {
  it('reads the name and picture Google provides', () => {
    assert.deepEqual(readProfileMeta({ full_name: ' Nora Lind ', avatar_url: 'https://lh3.googleusercontent.com/a/x' }), {
      name: 'Nora Lind',
      avatarUrl: 'https://lh3.googleusercontent.com/a/x',
    })
    assert.deepEqual(readProfileMeta({ name: 'Nora', picture: 'https://example.com/p.png' }), {
      name: 'Nora',
      avatarUrl: 'https://example.com/p.png',
    })
  })

  it('ignores missing, odd or non-https values', () => {
    assert.deepEqual(readProfileMeta(undefined), { name: '', avatarUrl: null })
    assert.deepEqual(readProfileMeta({ full_name: 42, avatar_url: 'javascript:alert(1)' }), { name: '', avatarUrl: null })
  })

  it('makes initials from the name, else the email', () => {
    assert.equal(initialsFor('Nora Ann Lind', 'n@x.com'), 'NL')
    assert.equal(initialsFor('nora', 'n@x.com'), 'N')
    assert.equal(initialsFor('', 'zed@x.com'), 'Z')
    assert.equal(initialsFor('', ''), '?')
  })
})
