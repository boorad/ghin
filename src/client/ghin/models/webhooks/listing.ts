import { z } from 'zod'
import { type WebhookPingRecord, schemaWebhookEnvelope, schemaWebhookPingRecord } from './envelope'

// GHIN's /user/webhooks.json 400s on 'course' and 'gpa', though both remain
// webhook settings and envelope types.
export const schemaWebhooksListObjectType = z.enum(['golfer', 'score', 'revision', 'club', 'crs'])
export type WebhooksListObjectType = z.infer<typeof schemaWebhooksListObjectType>

export const schemaWebhooksListEntityType = z.enum(['CrsCourse', 'CrsFacility', 'AssociationSeason', 'CrsTeeSet'])
export type WebhooksListEntityType = z.infer<typeof schemaWebhooksListEntityType>

export const schemaWebhooksListRequest = z.object({
  page: z.number().int().positive().default(1),
  per_page: z.number().int().positive().max(100).default(25),
  from_date: z.string().optional(),
  to_date: z.string().optional(),
  status: z.union([z.literal('sent'), z.literal('not sent')]).optional(),
  object_type: schemaWebhooksListObjectType.optional(),
  object_id: z.number().int().optional(),
  secondary_object_type: z.literal('golfer').optional(),
  secondary_object_id: z.number().int().optional(),
  entity_type: schemaWebhooksListEntityType.optional(),
})

export type WebhooksListRequest = z.input<typeof schemaWebhooksListRequest>

// Test pings are split into `pings` so they neither fail the whole response nor
// widen `webhooks`. Any other unknown row shape still fails validation.
export const schemaWebhooksListResponse = z
  .object({
    webhooks: z.array(z.union([schemaWebhookEnvelope, schemaWebhookPingRecord])),
  })
  .passthrough()
  .transform((response) => {
    const webhooks: z.infer<typeof schemaWebhookEnvelope>[] = []
    const pings: WebhookPingRecord[] = []
    for (const row of response.webhooks) {
      if ('object_type' in row.payload) {
        webhooks.push(row as z.infer<typeof schemaWebhookEnvelope>)
      } else {
        pings.push(row as WebhookPingRecord)
      }
    }
    return { ...response, webhooks, pings }
  })

export type WebhooksListResponse = z.infer<typeof schemaWebhooksListResponse>

export const schemaIterateUndeliveredRequest = z.object({
  object_type: schemaWebhooksListObjectType.optional(),
  from_date: z.string().optional(),
  to_date: z.string().optional(),
  per_page: z.number().int().positive().max(100).optional().default(25),
})

export type IterateUndeliveredRequest = z.input<typeof schemaIterateUndeliveredRequest>

export const schemaWebhookResendRequest = z.object({
  webhook_id: z.number().int().positive(),
  is_crs_webhook: z.boolean().optional().default(false),
})

export type WebhookResendRequest = z.input<typeof schemaWebhookResendRequest>
