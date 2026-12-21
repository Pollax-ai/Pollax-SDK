# API Reference

Complete reference for the Pollax SDK.

## Client Initialization

### TypeScript/JavaScript

```typescript
import Pollax from 'pollax';

const pollax = new Pollax({
  apiKey: string;        // Required: Your API key
  baseURL?: string;      // Optional: API base URL
  timeout?: number;      // Optional: Request timeout (ms)
  maxRetries?: number;   // Optional: Max retry attempts
  tenantId?: string;     // Optional: Organization/tenant ID
});
```

### Python

```python
from pollax import Pollax

client = Pollax(
    api_key: str,          # Required: Your API key
    base_url: str = "https://api.pollax.ai",  # Optional
    timeout: float = 30.0, # Optional: Request timeout (seconds)
    max_retries: int = 3,  # Optional: Max retry attempts
    tenant_id: str = None, # Optional: Organization/tenant ID
)
```

## Agents

### create()

Create a new AI agent.

**Parameters:**

| Name | Type | Required | Description |
|------|------|----------|-------------|
| name | string | Yes | Agent name |
| system_prompt | string | Yes | System prompt for the agent |
| description | string | No | Agent description |
| provider | string | No | AI provider. Use `pollax`; any value the API accepts works |
| model | string | No | Model name. Leave out for the default |
| language | string | No | Language the agent speaks, such as `en-IN`, `hi-IN` or `te-IN`. On `update`, send `reply_language` and `stt_language` |
| welcome_message | string | No | First words of the call |
| voice_provider | string | No | Voice provider. Use `pollax` |
| voice_id | string | No | Voice ID, for example `pollax-meera-en` |
| stt_provider | string | No | Speech-to-text provider. Use `pollax` |
| temperature | number | No | Model temperature (0-1) |
| max_tokens | number | No | Maximum tokens |

**Returns:** `Agent`

**Example:**

```typescript
const agent = await pollax.agents.create({
  name: 'Support Agent',
  system_prompt: 'You are helpful',
  provider: 'pollax',
  voice_id: 'pollax-meera-en',
  language: 'en-IN',
});
```

### list()

List all agents.

**Parameters:**

| Name | Type | Required | Description |
|------|------|----------|-------------|
| is_active | boolean | No | Filter by active status |
| skip | number | No | Number to skip |
| limit | number | No | Maximum to return |

**Returns:** `Agent[]`

### retrieve()

Get a single agent by ID.

**Parameters:**

| Name | Type | Required | Description |
|------|------|----------|-------------|
| agent_id | string | Yes | Agent ID |

**Returns:** `Agent`

### update()

Update an agent.

**Parameters:**

| Name | Type | Required | Description |
|------|------|----------|-------------|
| agent_id | string | Yes | Agent ID |
| name | string | No | New name |
| description | string | No | New description |
| system_prompt | string | No | New system prompt |
| is_active | boolean | No | Active status |
| knowledge_base_ids | string[] | No | Knowledge document IDs bound to the agent |

**Returns:** `Agent`

### setKnowledgeBaseIds() / set_knowledge_base_ids()

Bind knowledge documents to an agent (`PUT` with `knowledge_base_ids`).

```typescript
await pollax.agents.setKnowledgeBaseIds('agent_123', ['doc_1', 'doc_2']);
```

### delete()

Delete an agent.

**Parameters:**

| Name | Type | Required | Description |
|------|------|----------|-------------|
| agent_id | string | Yes | Agent ID |

**Returns:** `{ success: boolean }`

## Calls

### create()

Create a new voice call.

**Parameters:**

| Name | Type | Required | Description |
|------|------|----------|-------------|
| agent_id | string | Yes | Agent ID |
| to_number | string | Yes | Destination phone number |
| from_number | string | No | Caller phone number |
| metadata | object | No | Additional metadata |

**Returns:** `Call`

**Example:**

```python
call = client.calls.create(
    agent_id='agent_123',
    to_number='+1234567890',
    metadata={'customer_id': 'cust_456'},
)
```

To play one message instead of an AI call, leave `agent_id` out and pass `broadcast`, for example
`{ message: 'School is closed today.' }`.

### list() / listPage() / list_page()

List calls. Filters and sorting apply to all your calls, not only the page you ask for.
`listPage` adds the total.

**Parameters:**

| Name | Type | Required | Description |
|------|------|----------|-------------|
| agent_id | string | No | One agent |
| campaign_id | string | No | One campaign |
| status | string | No | For example `completed` or `failed` |
| direction | string | No | `inbound` or `outbound` |
| search | string | No | Phone number or agent name, or part of one |
| duration_min / duration_max | number | No | Seconds |
| date_from / date_to | string | No | Days, such as `2026-12-21` |
| created_from / created_before | string | No | Exact times with their zone, such as `2026-12-21T09:30:00+05:30` |
| transferred | boolean | No | Calls passed to a person |
| is_callback | boolean | No | Call-backs people asked for |
| hide_refused | boolean | No | Leave out calls the phone network refused |
| sort_by | string | No | `date`, `duration`, `status`, `direction`, `agent`, `phone` or `cost` |
| sort_dir | string | No | `asc` or `desc` |
| skip | number | No | Number to skip |
| limit | number | No | Maximum to return |

**Returns:** `Call[]`. An incoming call without an AI agent has no `agent_id`.

### export()

The calls that match the same filters, as CSV text. `timezone` sets the zone of the dates,
for example `Asia/Kolkata`; `columns` keeps only some columns.

**Returns:** `string`

### retrieve()

Get a single call by SID.

**Parameters:**

| Name | Type | Required | Description |
|------|------|----------|-------------|
| call_sid | string | Yes | Call SID |

**Returns:** `Call`

### end()

End an active call.

**Parameters:**

| Name | Type | Required | Description |
|------|------|----------|-------------|
| call_sid | string | Yes | Call SID |

**Returns:** `Call`

### transfer()

Hand a live call to a person. Without a destination, the agent's own transfer number or an
available team member is used.

**Parameters:**

| Name | Type | Required | Description |
|------|------|----------|-------------|
| call_sid | string | Yes | Call SID |
| to_number | string | No | Phone number to transfer to |
| to_agent_id | string | No | Team member to transfer to |
| queue_name | string | No | Queue to transfer to |
| prefer_queue | boolean | No | Try the queue before the number |
| reason | string | No | Shown to the person who takes the call |

**Returns:** the result of the transfer, not a `Call`

### getTranscript()

Get call transcript.

**Parameters:**

| Name | Type | Required | Description |
|------|------|----------|-------------|
| call_sid | string | Yes | Call SID |

**Returns:** `{ transcript: string, messages: any[] }`

### getRecording()

Get call recording URL.

**Parameters:**

| Name | Type | Required | Description |
|------|------|----------|-------------|
| call_sid | string | Yes | Call SID |

**Returns:** `{ url: string }`

### getAnalysis() / get_analysis()

Best-effort post-call analysis (`/analytics` then `/analysis`). Returns `null` if unavailable.

### listTransfers() / list_transfers()

`GET /calls/transfers` — transfer history with optional filters/pagination.

### broadcastHistory() / broadcast_history()

`GET /calls/broadcast-history` — recent one-way broadcasts (`limit` optional).

## Campaigns

### create()

Create a new campaign.

**Parameters:**

| Name | Type | Required | Description |
|------|------|----------|-------------|
| name | string | Yes | Campaign name |
| agent_id | string | No | Agent ID |
| scheduled_time | string | No | Scheduled start time (ISO 8601) |
| contacts | array | No | Array of contact objects |

**Returns:** `Campaign`

**Example:**

```typescript
const campaign = await pollax.campaigns.create({
  name: 'Q1 Outreach',
  agent_id: 'agent_123',
  contacts: [
    { name: 'John', phone: '+1234567890' },
    { name: 'Jane', phone: '+0987654321' },
  ],
});
```

### list()

List all campaigns.

**Parameters:**

| Name | Type | Required | Description |
|------|------|----------|-------------|
| status | string | No | Filter by campaign status |

**Returns:** `Campaign[]`

### listCallLines() / list_call_lines()

`GET /campaigns/:id/call-lines` — per-contact lines, filtered by `status`,
`interaction`, `phone` and `reply`, with `limit`, `offset`, `sort` and `order`.

### rerunPreview() / rerun_preview()

`GET /campaigns/:id/rerun-preview` — preview selective re-run filters.

### rerun()

`POST /campaigns/:id/rerun` — create a campaign from filtered lines.

### previewContacts() / preview_contacts()

`POST /campaigns/contacts/preview` — parse CSV/XLSX contacts before create.

### retrieve()

Get a single campaign by ID.

**Parameters:**

| Name | Type | Required | Description |
|------|------|----------|-------------|
| campaign_id | string | Yes | Campaign ID |

**Returns:** `Campaign`

### update()

Update a campaign.

**Parameters:**

| Name | Type | Required | Description |
|------|------|----------|-------------|
| campaign_id | string | Yes | Campaign ID |
| name | string | No | New name |
| agent_id | string | No | New agent ID |
| status | string | No | New status |

**Returns:** `Campaign`

### delete()

Delete a campaign.

**Parameters:**

| Name | Type | Required | Description |
|------|------|----------|-------------|
| campaign_id | string | Yes | Campaign ID |

**Returns:** `{ success: boolean }`

### start()

Start a campaign.

**Parameters:**

| Name | Type | Required | Description |
|------|------|----------|-------------|
| campaign_id | string | Yes | Campaign ID |

**Returns:** `Campaign`

### pause()

Pause a running campaign.

**Parameters:**

| Name | Type | Required | Description |
|------|------|----------|-------------|
| campaign_id | string | Yes | Campaign ID |

**Returns:** `Campaign`

### getAnalytics() / get_analytics()

`GET /campaigns/:id/analytics` — outcomes, talk time, hourly spread, broadcast
replies, and how each caller number is being answered.

### getLogs() / get_logs()

`GET /campaigns/:id/logs` — who did what and when.

### exportCallLines() / export_call_lines()

`GET /campaigns/:id/call-lines/export` — CSV text. Same filters as
`listCallLines` (`status`, `interaction`, `phone`, `reply`) plus `timezone`.

### updateTimeControls() / updateAutoRetry() / updateRescheduleSettings()

Daily calling hours (India time by default), automatic retries, and call-backs
the person asks for.

### listContactLists() / reuseContacts() / stageRerun()

Call an earlier list again. Pass the returned `upload_id` to
`create({ contacts_upload_id })`.

### uploadBroadcastRecording() / upload_broadcast_recording()

Your own voice for a broadcast: raw 24 kHz mono 16-bit audio.

### getStats()

Get campaign statistics.

**Parameters:**

| Name | Type | Required | Description |
|------|------|----------|-------------|
| campaign_id | string | Yes | Campaign ID |

**Returns:** Statistics object

## Knowledge Base

### upload()

Upload a document to the knowledge base.

**Parameters:**

| Name | Type | Required | Description |
|------|------|----------|-------------|
| name | string | Yes | Document name |
| file | File/Buffer | One of these | PDF, .docx, .txt or .md file, up to 10 MB |
| content | string | One of these | Text |
| url | string | One of these | Web page to read |
| type | string | No | Ending of the file name when `name` has none (`pdf`, `docx`, `txt`, `md`) |

**Returns:** `KnowledgeDocument`

**Example:**

```python
with open('manual.pdf', 'rb') as f:
    doc = client.knowledge.upload(
        name='Product Manual',
        file=f,
    )
```

### list()

List all knowledge documents.

**Returns:** `KnowledgeDocument[]`

### retrieve()

Get a single document by ID.

**Parameters:**

| Name | Type | Required | Description |
|------|------|----------|-------------|
| document_id | string | Yes | Document ID |

**Returns:** `KnowledgeDocument`

### delete()

Delete a document.

**Parameters:**

| Name | Type | Required | Description |
|------|------|----------|-------------|
| document_id | string | Yes | Document ID |

**Returns:** `{ success: boolean }`

### search()

Search the knowledge base.

**Parameters:**

| Name | Type | Required | Description |
|------|------|----------|-------------|
| query | string | Yes | Search query |
| limit | number | No | Maximum results (default: 5) |

**Returns:** Search results

### create()

Create a plain-text knowledge document (`POST /knowledge` JSON). Prefer this for guided Q&A so `retrieve` returns readable `content`.

```typescript
await pollax.knowledge.create({
  name: 'Fees FAQ',
  content: 'Annual tuition is ₹45,000.',
  type: 'txt',
});
```

### uploadFile() / upload_file()

Binary upload via `POST /knowledge/upload`.

### addUrl() / add_url()

Ingest a public URL (`POST /knowledge/url`).

### stats()

`GET /knowledge/stats` — aggregate knowledge stats for the account.

## Phone numbers

### list() / search() / purchase() / release()

Inventory and purchase flows (unchanged from 1.2).

### getNumberRequest() / requestNumber()

Dedicated-number support ticket (`GET`/`POST /phone-numbers/number-request`).

### update()

Update a number (e.g. `{ auto_renew: false }`).

### assign() / unassign()

Bind or clear an agent on a number.

### provision() / deprovision()

Enable or disable inbound telephony for a number.

## Wallet

### get() / retrieve()

`GET /wallet` — balance (`balance_inr`, `balance_paise`, …).

### ledger()

`GET /wallet/ledger` — ledger entries (`limit`, `page`).

## TTS

### broadcastPreview() / broadcast_preview()

`POST /tts/broadcast-preview` — preview one-way broadcast audio (`text`, `language`, `speed`, `resolved`).

## Analytics

### getStats()

Get dashboard statistics.

**Returns:** `DashboardStats`

**Example:**

```typescript
const stats = await pollax.analytics.getStats();
console.log(`Total calls: ${stats.total_calls}`);
console.log(`Success rate: ${stats.success_rate}`);
```

### getCallVolume()

Get call volume over time.

**Parameters:**

| Name | Type | Required | Description |
|------|------|----------|-------------|
| period | string | No | Time period (24h, 7d, 30d) |

**Returns:** Call volume data

### getNumberHealth() / getDeliveryDiagnostics() / getSpend() / getTopAgents()

Each takes `period` (24h, 7d, 30d) or `from` and `to`. In Python, write `from_`.
`getDeliveryDiagnostics` also takes `campaign_id`.

### getConcurrentUsage()

Calls in progress now, against the account's limit.

## Callbacks

### list() / update() / callNow()

`GET /callbacks`, `PATCH /callbacks/:id` (`due_at`, `status: 'cancelled'`,
`owner_user_id`, `reason`, `contact_name`), `POST /callbacks/:id/call-now`.

## Models

### Agent

```typescript
{
  id: string;
  name: string;
  description?: string;
  system_prompt: string;
  provider: string;           // 'pollax', 'openai', …
  model: string;
  voice_provider?: string;    // 'pollax', 'elevenlabs', …
  voice_id?: string;
  is_active: boolean;
  tenant_id: string;
  created_at: string;
  updated_at: string;
  calls_count?: number;
  success_rate?: string;
  avg_duration?: string;
}
```

### Call

```typescript
{
  call_sid: string;
  agent_id: string | null;    // null when no AI agent took part
  to_number: string;
  from_number?: string;
  status: string;             // initiated, ringing, in_progress, completed, transferred, failed, busy, no_answer, canceled, …
  transferred?: boolean;
  is_callback?: boolean;
  livemode?: boolean;         // false for calls made with a test key
  direction: 'inbound' | 'outbound';
  duration?: number;
  start_time?: string;
  end_time?: string;
  recording_url?: string;
  transcript?: string;
  metadata?: object;
  created_at: string;
}
```

### Campaign

```typescript
{
  id: string;
  name: string;
  agent_id?: string;
  status: 'draft' | 'scheduled' | 'running' | 'paused' | 'completed';
  scheduled_time?: string;
  contacts: Array<{
    name?: string;
    phone: string;
    email?: string;
    metadata?: object;
  }>;
  total_contacts: number;
  completed_calls: number;
  successful_calls: number;
  failed_calls: number;
  tenant_id: string;
  created_at: string;
  updated_at: string;
}
```

## Error Handling

### Error Types

- `PollaxError` - Base error class
- `AuthenticationError` - Authentication failed (401)
- `NotFoundError` - Resource not found (404)
- `RateLimitError` - Rate limit exceeded (429)
- `ValidationError` - Validation failed (400)

### Example

```python
from pollax import Pollax, PollaxError, AuthenticationError

try:
    agent = client.agents.retrieve('agent_123')
except AuthenticationError:
    print('Invalid API key')
except PollaxError as e:
    print(f'Error: {e.message} (Status: {e.status_code})')
```

## Rate Limits

- **Default**: 10,000 requests per minute
- **Burst**: Up to 100 requests per second

When rate limited, the SDK automatically retries with exponential backoff.

## Pagination

List endpoints support pagination:

```python
agents = client.agents.list(skip=0, limit=100)
```

## Webhooks

Live accounts send `call.completed`, `call.failed`, `callback.scheduled`, `callback.completed` and
the other `callback.*` events. Subscribe with `webhooks.create` and check each request with
`Pollax.verifyWebhookSignature` (Python: `Pollax.verify_webhook_signature`).
