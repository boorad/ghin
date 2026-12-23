import type { Result } from 'neverthrow'
import { err, ok } from 'neverthrow'
import {
  type WebhookDelivery,
  type WebhookEnvelope,
  type WebhookEnvelopePayload,
  schemaWebhookDelivery,
  schemaWebhookEnvelope,
} from '../client/ghin/models/webhooks'
import { ValidationError } from '../errors'

/**
 * Validates a row of the webhook delivery log (`{ id, payload, status }`) and
 * returns a typed result. For the body GHIN POSTs to your URL, use
 * `parseWebhookDelivery`. The inner `payload.object` shape is
 * not documented by USGA in Swagger; callers can narrow it by passing the
 * expected payload type, but no further validation happens here.
 *
 * The raw payload is deliberately NOT attached to the returned
 * ValidationError — webhook bodies can carry PII (golfer IDs, scores,
 * names) and we don't want it leaking into error logs or crash reports.
 */
export function parseWebhookEnvelope<T = unknown>(payload: unknown): Result<WebhookEnvelope<T>, ValidationError> {
  const parsed = schemaWebhookEnvelope.safeParse(payload)

  if (!parsed.success) {
    return err(new ValidationError(`Invalid webhook envelope: ${parsed.error.message}`))
  }

  return ok({
    id: parsed.data.id,
    payload: parsed.data.payload as WebhookEnvelopePayload<T>,
    status: parsed.data.status,
  })
}

/**
 * Validates the body GHIN POSTs to the webhook URL and returns a typed result.
 * It does not authenticate: compare `webhook_key` with the one your webhook
 * settings return before acting on it.
 *
 * As above, the raw body is not attached to the ValidationError.
 */
export function parseWebhookDelivery<T = unknown>(body: unknown): Result<WebhookDelivery<T>, ValidationError> {
  const parsed = schemaWebhookDelivery.safeParse(body)

  if (!parsed.success) {
    return err(new ValidationError(`Invalid webhook delivery: ${parsed.error.message}`))
  }

  return ok(parsed.data as WebhookDelivery<T>)
}
