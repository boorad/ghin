import { describe, expect, it } from 'vitest'
import { schemaWebhookSettings } from './settings'

// Captured from GHIN UAT for an account with nothing registered.
const unregisteredBody = {
  webhook_url: null,
  webhook_enabled: null,
  webhook_data_type: null,
  webhook_key: null,
  webhook_rollover_enabled: false,
  webhook_batch_enabled: { golfer: false },
}

describe('schemaWebhookSettings', () => {
  it('parses the unregistered account body with every map empty', () => {
    const parsed = schemaWebhookSettings.parse(unregisteredBody)

    expect(parsed.webhook_url).toEqual({})
    expect(parsed.webhook_data_type).toEqual({})
    expect(parsed.webhook_enabled).toEqual({})
    expect(parsed.webhook_key).toBeNull()
  })

  it('still parses maps whose leaves are null (#39)', () => {
    const parsed = schemaWebhookSettings.parse({
      webhook_url: { golfer: null, score: null },
      webhook_data_type: { golfer: null },
      webhook_enabled: { golfer: null },
    })

    expect(parsed.webhook_url).toEqual({ golfer: null, score: null })
    expect(parsed.webhook_enabled.golfer).toBeNull()
  })

  it('defaults missing maps to {}', () => {
    const parsed = schemaWebhookSettings.parse({})

    expect(parsed).toMatchObject({ webhook_url: {}, webhook_data_type: {}, webhook_enabled: {} })
    expect(parsed.webhook_key).toBeUndefined()
  })

  it('round-trips webhook_key', () => {
    expect(schemaWebhookSettings.parse({ webhook_key: 'abc123' }).webhook_key).toBe('abc123')
  })

  it('keeps the leaves of a registered body', () => {
    const parsed = schemaWebhookSettings.parse({
      webhook_url: { revision: 'https://example.com/hook' },
      webhook_data_type: { revision: 'all' },
      webhook_enabled: { revision: true },
      webhook_key: 'k',
    })

    expect(parsed.webhook_url.revision).toBe('https://example.com/hook')
    expect(parsed.webhook_data_type.revision).toBe('all')
    expect(parsed.webhook_enabled.revision).toBe(true)
  })

  it('still rejects a malformed leaf', () => {
    expect(schemaWebhookSettings.safeParse({ webhook_data_type: { golfer: 'sometimes' } }).success).toBe(false)
  })
})
