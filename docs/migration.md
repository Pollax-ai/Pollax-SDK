# Migration guide: 1.2 → 1.3

Pollax SDK **1.3.0** expands the client so integrators (including Onesaz) can call the public API without raw HTTP for wallet, phone ops, knowledge ingest, campaign reruns, transfers, and TTS preview.

## Install

```bash
npm install pollax@^1.3.0
# or
pip install "pollax>=1.3.0"
```

## New resources

### Wallet

```ts
const bal = await pollax.wallet.get();
const ledger = await pollax.wallet.ledger({ limit: 50 });
```

```python
bal = pollax.wallet.get()
ledger = pollax.wallet.ledger(limit=50)
```

### TTS

```ts
await pollax.tts.broadcastPreview({ text: 'Hello', language: 'hi', speed: 1 });
```

```python
pollax.tts.broadcast_preview(text='Hello', language='hi', speed=1)
```

## Expanded methods

| Area | New methods (TS) | Python |
|------|------------------|--------|
| Phone | `getNumberRequest`, `requestNumber`, `update`, `assign`, `unassign`, `provision`, `deprovision` | snake_case equivalents |
| Knowledge | `create`, `uploadFile`, `addUrl`, `stats` | `create`, `upload_file`, `add_url`, `stats` |
| Agents | `setKnowledgeBaseIds` | `set_knowledge_base_ids` |
| Calls | `listTransfers`, `broadcastHistory`, `getAnalysis` | `list_transfers`, `broadcast_history`, `get_analysis` |
| Campaigns | `list({ status })`, `listCallLines`, `rerunPreview`, `rerun`, `previewContacts` | snake_case equivalents |

## Breaking changes

None intended for 1.3.0. Existing 1.2 call sites (`agents`, `calls.create`, `campaigns.create`, `knowledge.upload` → `POST /knowledge`) keep working.

Note: prefer `knowledge.uploadFile` for the binary `POST /knowledge/upload` path; `knowledge.upload` still posts multipart to `/knowledge` (fixed in 1.6).

## Onesaz / multi-tenant apps

Keep institute API-key resolution and CRM/DB side-effects outside the SDK. Construct one client per request:

```ts
const pollax = new Pollax({
  apiKey: instituteKey,
  baseURL: process.env.POLLAX_API_URL || 'https://api.pollax.ai',
});
```

See [SDK_ONESAZ_GAP_CHECKLIST.md](./SDK_ONESAZ_GAP_CHECKLIST.md) for the full method ↔ endpoint map.

---

# Migration guide: 1.3 → 1.4

Pollax SDK **1.4.0** adds campaign hangup controls and cheap live-call polling. No breaking changes.

## Install

```bash
npm install pollax@^1.4.0
# or
pip install "pollax>=1.4.0"
```

## New methods

| Area | TypeScript | Python |
|------|------------|--------|
| Campaigns | `pause(id, { hangup_active })`, `hangupActive(id)` | `pause(..., hangup_active=True)`, `hangup_active(id)` |
| Calls | `live({ limit })`, `liveCount()` | `live(limit=…)`, `live_count()` |

`pause(id)` with no args still only stops new dials (same as 1.3). Pass `hangup_active: true` to also disconnect live / ringing legs.

# Migration guide: 1.4 → 1.5

```bash
npm install pollax@^1.5.0
pip install "pollax>=1.5.0"
```

- `campaigns.list()` now returns your campaigns. It always returned `[]` before.
- `campaigns.rerun()` in TypeScript is typed as it always answered:
  `{ campaign, source_campaign_id, selected_count }`. Read `result.campaign.id`.
- `voiceCloning.create()` sends one recording. Voices for live AI calls also need
  `consent_file` and `consent_confirmed`.
- `agents.test`, `analytics.getAgentPerformance` and `analytics.export` are gone;
  the API never had them.

# Migration guide: 1.5 → 1.6

```bash
npm install pollax@^1.6.0
pip install "pollax>=1.6.0"
```

Nothing to change in code that runs today. These types now match what the API sends, so a
TypeScript build can point at places to fix:

- `Call.agent_id` can be `null`: an incoming call may have no AI agent.
- `calls.transfer()` returns the result of the transfer, not a `Call`.
- `analytics.getStats()` gives `success_rate` and `avg_duration` as numbers.
- Provider, status and integration types accept values the SDK does not know yet.

In Python, `agents.create()` no longer sends `provider="openai"` and `model="gpt-4"` when you leave
them out. Pass `provider="pollax"`.

`knowledge.upload()` now works for files and web pages. Before, it saved the document without
their text; upload those documents again.
