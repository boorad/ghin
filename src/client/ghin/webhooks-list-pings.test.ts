import { afterEach, describe, expect, it, vi } from 'vitest'

import { GhinClient } from '.'

const exp = Math.floor(Date.now() / 1000) + 86_400
const jwt = `${[{ alg: 'none' }, { exp }]
  .map((part) => Buffer.from(JSON.stringify(part)).toString('base64url'))
  .join('.')}.sig`

const ping = {
  id: 1,
  status: 'sent',
  payload: {
    success: 'The webhook works properly!',
    webhook_key: 'k',
    webhook_id: 2,
    webhook_sent_at: '2026-12-22T13:54:23.411Z',
    environment: 'staging',
  },
}

const envelope = {
  id: 3,
  status: 'not sent',
  payload: {
    object: {},
    object_type: 'revision',
    action: 'create',
    webhook_key: 'k',
    webhook_sent_at: '2026-12-22T13:54:23.411Z',
    environment: 'staging',
  },
}

/** Real client; only `fetch` is stubbed. Each list call takes the next page. */
function client(...pages: unknown[][]) {
  vi.stubGlobal('fetch', async (input: unknown) => {
    const url = String(input)
    const body = url.includes('firebaseinstallations')
      ? { authToken: { token: 'session' } }
      : url.includes('/users/login.json')
        ? { user: { id: '1' }, token: jwt }
        : { webhooks: pages.shift() ?? [] }
    return new Response(JSON.stringify(body), { headers: { 'content-type': 'application/json' } })
  })

  return new GhinClient({ username: 'u', password: 'p', apiAccess: true, baseUrl: 'https://ghin.test/api' })
}

describe('webhook delivery log with test pings', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('returns pings apart from envelopes', async () => {
    const result = await client([ping, envelope]).webhooks.list()

    const value = result._unsafeUnwrap()
    expect(value.webhooks.map((w) => w.id)).toEqual([3])
    expect(value.pings.map((w) => w.id)).toEqual([1])
  })

  it('still rejects a row that is neither', async () => {
    const result = await client([{ id: 4, status: 'sent', payload: { object: {} } }]).webhooks.list()

    expect(result.isErr()).toBe(true)
  })

  it('keeps paging past a full page that includes a ping', async () => {
    const ids: number[] = []

    for await (const item of client([ping, envelope], [envelope]).webhooks.iterateUndelivered({ per_page: 2 })) {
      ids.push(item._unsafeUnwrap().id)
    }

    expect(ids).toEqual([3, 3])
  })
})
