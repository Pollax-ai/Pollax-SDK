# Changelog

All notable changes to the Pollax SDK will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

## [1.6.0] - 2026-12-21

Reads everything the API sends today, and adds the calls and incoming call
settings released since 1.5.

### Fixed
- **Python: `agents.list`, `calls.list`, `integrations.list`, `api_keys.list` and
  `analytics.get_stats` failed** as soon as an answer held something the SDK did
  not know: a `pollax` agent, a call without an agent, a transferred call, a
  `onesaz` integration, a rate sent as a number. Models now accept new values and
  fields.
- **`knowledge.upload` lost the content of files and web pages.** Files go to
  `/knowledge/upload` with a proper file name, links to `/knowledge/url`, text to
  `/knowledge`. Calling it with none of them now throws.
- `apiKeys.list` returns a list, and `create` returns the new key as `key`.
- `calls.transfer` sends the number under the name the API reads.
- Python: `calls.transfer` failed after the transfer had already happened.
- Python: `agents.create` no longer asks for OpenAI's GPT-4 when you do not
  choose a provider.
- Python: errors show the API's own message.
- TypeScript: `provider`, `status` and integration types accept `pollax` and
  other new values, so `as any` is no longer needed.

### Added
- **Calls** — `list`, `listPage` and `statsSummary` take `campaign_id`,
  `search`, numbers, duration, dates, `transferred` and `is_callback`; `list` and
  `listPage` also sort. `export` returns every matching call as CSV. `create`
  takes `broadcast` to play one message without an agent;
  `agent_id` can then be left out. `transfer` takes
  `to_agent_id`, `queue_name`, `prefer_queue` and `reason`.
- **Campaigns** — `listIncomingCalls`: who called back, with their replies.
  `listCallLines` and `exportCallLines` take `reason` (`wrong_number`, `busy`,
  `not_reachable`, `no_answer`, `not_connected`).
- **Phone numbers** — `listIncomingMessages` and `updateIncomingSettings`: let a
  number answer with the agent, play a message, forward or only log the call.
- **Agents** — `language` on create, `welcome_message` on create and update.
- **API keys** — `mode` (`live` or `test`) and an expiry in days.

### Changed
- Types follow the API: `Call.agent_id` can be `null`, `transfer` returns the
  result of the transfer instead of a `Call`, and the dashboard rates are numbers.

### Documented
- **Per-call personalization with `variables`** — documented how `variables`
  (already accepted by `calls.create` / `campaigns.create` since 1.1.0) flow into
  the live AI conversation: they fill `{{placeholders}}` in the agent's system
  prompt and welcome message, and are supplied as caller context so the agent can
  answer questions from the data. Clarified placeholder conventions —
  `{{variable}}` (also accepts `{variable}`) for agent prompts/welcome, `{variable}`
  for the one-way `announcement_message`. No API or signature change.

## [1.5.0] - 2026-12-18

Everything the Pollax campaign pages can do, from the SDK, plus repairs to
methods that called addresses the API does not have.

### Added (both SDKs)
- **Campaign analytics** — `getAnalytics` (outcomes, talk time, hourly spread,
  broadcast replies, number health and spam signal), `getLogs`, `getOverview`.
- **Call lines** — `listCallLines` takes `status`, `interaction`, `phone`,
  `reply`, `sort`, `order` and `offset`; `getCallLine`; `exportCallLines` (CSV).
- **Campaign settings** — `updateTimeControls`, `updateAutoRetry`,
  `updateRescheduleSettings`; `create` documents several caller numbers,
  `broadcast`, concurrency, retries, calling hours and staged contact lists.
- **Contact lists** — `listContactLists`, `reuseContacts`, `stageRerun`,
  `uploadBroadcastRecording`; `previewContacts` takes `mode`.
- **`callbacks` resource** — `list`, `update`, `callNow`.
- **Calls** — `getLiveTranscript`, `join`, `control`, `getRecordingAudio`,
  `statsSummary`.
- **Analytics** — `getNumberHealth`, `getDeliveryDiagnostics`, `getSpend`,
  `getTopAgents`, `getConcurrentUsage`.
- **Agents** — `duplicate`, `setAutoCallback`.
- **Phone numbers** — `retrieve`, `listUnassigned`.
- **Voice cloning** — `providers`, `update`, recorded consent.

### Fixed
- `campaigns.list` always returned an empty list. `listPage` adds the total.
- `campaigns.getStats`, `campaigns.uploadContacts`, `calls.getTranscript`,
  `calls.getRecording`, `phoneNumbers.search` and every `voiceCloning` method
  called addresses the API does not have, so they always failed.
- `campaigns.rerun` returns `{ campaign, source_campaign_id, selected_count }`
  in TypeScript; Python returns the new `Campaign`.
- File uploads work with a Node `Buffer`, and Python uploads send the right
  content type.
- Errors on CSV and audio requests keep the server's message.

### Removed
- `agents.test`, `analytics.getAgentPerformance` and `analytics.export`. The API
  never had them and every call failed. Use `analytics.getTopAgents`,
  `calls.statsSummary` or `campaigns.exportCallLines`.

## [1.4.0] - 2026-11-21

Campaign hangup controls and cheap live-call polling (mid-call status on Redis).

### Added
- **Campaigns** — `pause(id, { hangup_active })` / `pause(..., hangup_active=True)`;
  `hangupActive` / `hangup_active` (`POST …/hangup-active`).
- **Calls** — `live({ limit })` / `live(limit=…)`, `liveCount` / `live_count`
  (`GET /calls/live`, `GET /calls/live/count`).

### Changed
- User-Agent strings bumped to `1.4.0`.
- Package versions: npm `pollax@1.4.0`, PyPI `pollax==1.4.0`.

## [1.3.0] - 2026-11-12

Onesaz path-B expansion: close SDK gaps so CRM integrators can use the SDK
instead of raw axios against `/api/v1`. See `docs/SDK_ONESAZ_GAP_CHECKLIST.md`.

### Added

#### Both SDKs
- **`wallet` resource** — `get`/`retrieve`, `ledger({ limit })`
  (`GET /wallet`, `GET /wallet/ledger`).
- **`tts` resource** — `broadcastPreview` / `broadcast_preview`
  (`POST /tts/broadcast-preview`).
- **Phone numbers** — `getNumberRequest` / `requestNumber`, `update`,
  `assign` / `unassign`, `provision` / `deprovision`.
- **Knowledge** — `create` (JSON text), `uploadFile` → `POST /knowledge/upload`,
  `addUrl` → `POST /knowledge/url`, `stats` → `GET /knowledge/stats`.
- **Agents** — `setKnowledgeBaseIds` / `set_knowledge_base_ids`;
  `knowledge_base_ids` on update types / models.
- **Calls** — `listTransfers`, `broadcastHistory`, `getAnalysis`.
- **Campaigns** — `list({ status })`, `listCallLines`, `rerunPreview`,
  `rerun`, `previewContacts`.

### Changed
- User-Agent strings bumped to `1.3.0`.
- Package versions: npm `pollax@1.3.0`, PyPI `pollax==1.3.0`.
- Phone search unwraps `{ numbers: [...] }` envelopes.
- Python `request()` accepts multipart `data=` form fields alongside `files=`.


## [1.1.0] - 2026-06-04

This release aligns the SDKs with the public API surface shipped in the
`feat/public-api-foundations` backend branch: Bearer-API-key auth, idempotency,
signed outbound webhooks, and per-key rate limiting.

### Added

#### Both SDKs
- **`webhooks` resource** for managing outbound webhook subscriptions:
  `create`, `list`, `retrieve`, `update`, `delete`, `rotate_secret` /
  `rotateSecret`, `list_deliveries` / `listDeliveries`. Backed by
  `POST /api/v1/webhooks` and friends.
- **`Pollax.verifyWebhookSignature(...)`** / **`Pollax.verify_webhook_signature(...)`**
  — static helper to validate the `Pollax-Signature: t=…,v1=…` HMAC SHA-256
  header on incoming webhooks. Stripe-style; uses timing-safe compare and a
  5-minute timestamp tolerance by default.
- **`idempotencyKey` / `idempotency_key` parameter** on `calls.create()` and
  `campaigns.create()` — forwards as `Idempotency-Key` request header. Safe to
  retry on network errors without double-creating.
- **Rate-limit info on the client** — `Pollax.lastRateLimit` (TS) /
  `Pollax.last_rate_limit` (Py) populated from `X-RateLimit-*` /
  `RateLimit-*` response headers after every request.
- **`CallStatus` exported type / Literal** for narrowing call status values.

### Changed
- **BREAKING (data contract — actually a fix):** Call `status` values now match
  what the backend emits: `'initiated' | 'ringing' | 'in_progress' | 'completed'
  | 'failed' | 'busy' | 'no_answer' | 'voicemail'`. Previously the SDKs declared
  the wrong shape (`'queued'`, `'in-progress'`, `'no-answer'`) — type-narrowed
  consumers will see a one-line update.
- Repository URLs in `package.json` / `pyproject.toml` corrected to
  `github.com/pollaxai/Pollax-SDK`.
- User-Agent strings bumped to `1.1.0`.

### Migration from 1.0.0

```ts
// Before
if (call.status === 'in-progress') { ... }    // dead code — backend never sent this
// After
if (call.status === 'in_progress') { ... }
```

```python
# Idempotent outbound call (recommended for any retried POST)
call = client.calls.create(
    agent_id="agent_123",
    to_number="+91...",
    idempotency_key=f"order-{order.id}",
)
```

```js
// Verify a webhook
import { Pollax } from 'pollax';
Pollax.verifyWebhookSignature(rawBody, req.header('Pollax-Signature'), SECRET);
```

## [1.0.0] - 2024-01-18

### Added

#### TypeScript/JavaScript
- Initial release of TypeScript/JavaScript SDK
- Full TypeScript support with type definitions
- Agent management (create, list, retrieve, update, delete)
- Call operations (create, list, retrieve, end, transfer)
- Campaign management with bulk calling
- Knowledge base integration
- Analytics and reporting
- Integrations management
- Phone number management
- API key management
- Voice cloning support
- Automatic retry logic with exponential backoff
- Comprehensive error handling
- Browser and Node.js support

#### Python
- Initial release of Python SDK
- Full type hints with Pydantic models
- Agent management (create, list, retrieve, update, delete)
- Call operations (create, list, retrieve, end, transfer)
- Campaign management with bulk calling
- Knowledge base integration
- Analytics and reporting
- Integrations management
- Phone number management
- API key management
- Voice cloning support
- Automatic retry logic with exponential backoff
- Comprehensive error handling
- Context manager support
- Python 3.8+ support

#### Documentation
- Quick start guide
- Complete API reference
- Usage examples for all features
- Best practices guide
- Contributing guidelines

#### Examples
- Basic call examples
- Bulk campaign examples
- Knowledge base integration examples
- Analytics and reporting examples

### Features

- Type-safe API clients
- Automatic retries with exponential backoff
- Rate limit handling
- Comprehensive error types
- Webhook support
- Real-time call monitoring
- Transcript and recording access
- Campaign progress tracking
- Knowledge base search
- Analytics data export

### Security

- API key authentication
- Secure HTTPS connections
- No sensitive data logging

## [Unreleased]

### Planned

- Go SDK
- PHP SDK
- Webhook signature verification
- WebSocket support for real-time events
- Streaming call transcripts
- Advanced analytics queries
- Integration templates
- CLI tool
- Docker images
- CI/CD examples

---

## Release Notes

### Version 1.0.0 - Initial Release

This is the first stable release of the Pollax SDK, providing production-ready client libraries for TypeScript/JavaScript and Python.

**Key Features:**
- Complete coverage of Pollax API endpoints
- Type-safe interfaces in both languages
- Automatic error handling and retries
- Comprehensive documentation and examples
- Production-ready code quality

**Breaking Changes:**
- None (initial release)

**Migration Guide:**
- None (initial release)

**Known Issues:**
- None

**Deprecations:**
- None

---

For detailed changes, see the [commit history](https://github.com/pollax/pollax-sdk/commits/main).

To report issues or request features, visit our [GitHub Issues](https://github.com/pollax/pollax-sdk/issues).
