---
'@spicygolf/ghin': patch
---

`webhooks.list` no longer fails when the delivery log holds a test ping. Ping records are returned in a new `pings` array; `webhooks` keeps its shape.
