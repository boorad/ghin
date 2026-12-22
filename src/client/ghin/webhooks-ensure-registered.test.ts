import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { CacheClient } from '../../models'
import { GhinClient } from './index'

// Real client + real schema; only `fetch` is stubbed. The `fetchCustomPath`
// mocks in index.test.ts never run the schema, which is how null event maps
// from an unregistered account slipped through.
global.fetch = vi.fn()

vi.mock('jwt-decode', () => ({ jwtDecode: vi.fn() }))

const URL_ = 'https://example.com/hooks/revision'

const unregistered = {
  webhook_url: null,
  webhook_enabled: null,
  webhook_data_type: null,
  webhook_key: null,
  webhook_rollover_enabled: false,
  webhook_batch_enabled: { golfer: false },
}

const registered = {
  webhook_url: { revision: URL_ },
  webhook_data_type: { revision: 'all' },
  webhook_enabled: { revision: true },
  webhook_key: 'k',
}

const jsonOk = (body: unknown) => ({ ok: true, json: async () => body }) as unknown as Response

describe('webhooks.ensureRegistered against the real settings schema', () => {
  const cache: CacheClient = { read: async () => 'cached-access-token', write: async () => undefined }

  const client = async () => {
    const { jwtDecode } = await import('jwt-decode')
    vi.mocked(jwtDecode).mockReturnValue({ exp: Math.floor(Date.now() / 1000) + 3600 })

    return new GhinClient({ username: 'testuser', password: 'testpass', cache })
  }

  const patches = () => vi.mocked(fetch).mock.calls.filter(([, init]) => init?.method === 'PATCH')

  beforeEach(() => {
    vi.mocked(fetch).mockReset()
  })

  it('registers on an account whose GET returns null maps', async () => {
    vi.mocked(fetch).mockResolvedValueOnce(jsonOk(unregistered)).mockResolvedValueOnce(jsonOk(registered))

    const result = await (await client()).webhooks.ensureRegistered({ event: 'revision', url: URL_, dataType: 'all' })

    expect(result.isOk()).toBe(true)
    expect(result._unsafeUnwrap().changed).toBe(true)
    expect(patches()).toHaveLength(1)
    expect(JSON.parse(patches()[0]?.[1]?.body as string)).toEqual({
      webhook_url: { revision: URL_ },
      webhook_data_type: { revision: 'all' },
      webhook_enabled: { revision: true },
    })
  })

  it('sends no PATCH when the event is already registered as requested', async () => {
    vi.mocked(fetch).mockResolvedValueOnce(jsonOk(registered))

    const result = await (await client()).webhooks.ensureRegistered({ event: 'revision', url: URL_, dataType: 'all' })

    expect(result._unsafeUnwrap().changed).toBe(false)
    expect(patches()).toHaveLength(0)
  })
})
