# Webhook settings: null event maps from an unregistered account

## Problem

`GET /user/webhook_settings.json` on an account with nothing registered returns `null` for the whole
`webhook_url`, `webhook_data_type` and `webhook_enabled` maps (plus `webhook_key: null`,
`webhook_rollover_enabled: false`, `webhook_batch_enabled: {"golfer": false}`). Verified against UAT. 0.20.1 threw a
`ZodError` because `.default({})` only replaces `undefined`, so `webhooks.ensureRegistered` (which reads settings
first) could not register on a fresh account.

## Live tracker

- [x] Fold `null`/`undefined` response maps to `{}` in `schemaWebhookSettings` (output type unchanged)
- [x] Expose `webhook_key` (`string | null | undefined`) additively
- [x] Real-schema tests: `settings.test.ts` and `ensure-registered.test.ts` (only `fetch` stubbed)

## Decisions

None asked.

## Assumptions

- Plain `.nullish()` is not enough: a null map would reach `ensureRegistered` and crash on `current.webhook_url[event]`.
- `webhook_key` may authenticate deliveries; unconfirmed, so no behavior is attached to it.
- PATCH/request schemas stay strict. `webhook_rollover_enabled` and `webhook_batch_enabled` stay unexposed.
