---
'@spicygolf/ghin': patch
---

Accept `null` event maps from `webhooks.get` on an account with nothing registered.

GHIN answers `GET /user/webhook_settings.json` with `null` for `webhook_url`, `webhook_data_type` and `webhook_enabled` (not just null leaves) until something is registered. The schema only defaulted a missing map, so the response threw a `ZodError` and `webhooks.ensureRegistered` could never register on a fresh account. Null and missing maps now both parse to `{}`, so `WebhookSettings` is unchanged. The response also exposes `webhook_key` (`string | null | undefined`).
