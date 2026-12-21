# Pollax SDK

Official TypeScript and Python client libraries for the [Pollax](https://pollax.ai) AI Voice Platform.

[![npm version](https://img.shields.io/npm/v/pollax.svg)](https://www.npmjs.com/package/pollax)
[![PyPI version](https://img.shields.io/pypi/v/pollax.svg)](https://pypi.org/project/pollax/)
[![CI](https://github.com/Pollax-ai/Pollax-SDK/actions/workflows/ci.yml/badge.svg)](https://github.com/Pollax-ai/Pollax-SDK/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](./LICENSE)

## Install

```bash
# TypeScript / JavaScript
npm install pollax

# Python 3.8+
pip install pollax
```

Go SDK: **coming soon** (not published yet).

## Auth

Create an API key in the Pollax dashboard, then:

```typescript
import { Pollax } from 'pollax';

const pollax = new Pollax({
  apiKey: process.env.POLLAX_API_KEY!, // e.g. sk_test_...
});
```

```python
import os
from pollax import Pollax

pollax = Pollax(api_key=os.environ['POLLAX_API_KEY'])
```

Never commit live keys. See [SECURITY.md](./SECURITY.md).

## Quick start

### TypeScript

```typescript
import { Pollax } from 'pollax';

const pollax = new Pollax({ apiKey: process.env.POLLAX_API_KEY! });

const agent = await pollax.agents.create({
  name: 'Customer Support Agent',
  system_prompt: 'You are a helpful customer support agent.',
  provider: 'pollax',
  voice_id: 'pollax-meera-en',
  language: 'en-IN',
});

const call = await pollax.calls.create({
  agent_id: agent.id,
  to_number: '+1234567890',
});

console.log('Call initiated:', call.call_sid);
```

### Python

```python
import os
from pollax import Pollax

pollax = Pollax(api_key=os.environ['POLLAX_API_KEY'])

agent = pollax.agents.create(
    name='Customer Support Agent',
    system_prompt='You are a helpful customer support agent.',
    provider='pollax',
    voice_id='pollax-meera-en',
    language='en-IN',
)

call = pollax.calls.create(
    agent_id=agent.id,
    to_number='+1234567890',
)

print(f'Call initiated: {call.call_sid}')
```

## Resources (1.6+)

| Resource | Examples |
|----------|----------|
| `agents` | create, list, update, `setKnowledgeBaseIds` |
| `calls` | create (AI call or one recorded message), list, listPage, **`export`** (CSV), transfer, `listTransfers`, `broadcastHistory`, `getAnalysis`, **`live` / `liveCount`** |
| `campaigns` | create, list, start/pause/resume/complete, **`pause({ hangup_active })`**, **`hangupActive`**, `getAnalytics`, `getLogs`, `listCallLines`, `exportCallLines`, **`listIncomingCalls`**, `updateTimeControls`, `rerun`, `previewContacts`, `listContactLists` |
| `knowledge` | create (text), upload (file, link or text), `uploadFile`, `addUrl`, search, stats |
| `phoneNumbers` | list, search, purchase, assign/unassign, provision/deprovision, number request, **`listIncomingMessages`**, **`updateIncomingSettings`** |
| `callbacks` | list, update, `callNow` |
| `wallet` | get balance, ledger |
| `tts` | `broadcastPreview` |
| `webhooks` | subscriptions + `Pollax.verifyWebhookSignature` |

### Campaign hangup + live calls (1.4)

```typescript
// Pause dialing only
await pollax.campaigns.pause('campaign_123');

// Pause and hang up live / ringing legs
await pollax.campaigns.pause('campaign_123', { hangup_active: true });

// Hang up live legs without pausing
await pollax.campaigns.hangupActive('campaign_123');

// Cheap live-call polling (Redis mid-call state)
const { count, data } = await pollax.calls.live({ limit: 100 });
const live = await pollax.calls.liveCount();
```

```python
pollax.campaigns.pause('campaign_123')
pollax.campaigns.pause('campaign_123', hangup_active=True)
pollax.campaigns.hangup_active('campaign_123')

live = pollax.calls.live(limit=100)
count = pollax.calls.live_count()
```

### Campaign analytics (1.5)

```typescript
const { campaigns, total } = await pollax.campaigns.listPage({ limit: 20 });
const { outcomes, number_health, broadcast_replies } =
  await pollax.campaigns.getAnalytics(campaigns[0].id);
const csv = await pollax.campaigns.exportCallLines(campaigns[0].id, { reply: 'yes' });
```

### Call filters, CSV and incoming calls (1.6)

```typescript
// Filter and sort on the server, over all your calls
const calls = await pollax.calls.list({
  campaign_id: 'campaign_123',
  transferred: true,
  sort_by: 'duration',
  sort_dir: 'desc',
});
const csv = await pollax.calls.export({ campaign_id: 'campaign_123', timezone: 'Asia/Kolkata' });

// People who called back on a campaign's numbers
const { summary, calls: callers } = await pollax.campaigns.listIncomingCalls('campaign_123');

// What a number does when someone calls it: agent, message, forward or log
await pollax.phoneNumbers.updateIncomingSettings({
  phone_number_ids: ['number_123'],
  mode: 'forward',
  forward: { to: '9876543210', limit: 3 },
});
```

```python
calls = pollax.calls.list(campaign_id='campaign_123', transferred=True, sort_by='duration', sort_dir='desc')
csv = pollax.calls.export(campaign_id='campaign_123', timezone='Asia/Kolkata')
incoming = pollax.campaigns.list_incoming_calls('campaign_123')
pollax.phone_numbers.update_incoming_settings(
    ['number_123'], 'forward', forward={'to': '9876543210', 'limit': 3},
)
```

## Personalizing calls with variables

```typescript
const call = await pollax.calls.create({
  agent_id: agent.id,
  to_number: '+1234567890',
  variables: {
    contact_name: 'Alex',
    amount_due: '120',
    due_date: '2025-07-01',
  },
});
```

Use `{{contact_name}}` in agent system prompts / welcome messages. Use `{contact_name}` in one-way `announcement_message`.

## Versioning

This project follows [Semantic Versioning](https://semver.org/):

- **MAJOR** — breaking API or type changes
- **MINOR** — new methods / endpoints (backward compatible)
- **PATCH** — bug fixes and docs

See [CHANGELOG.md](./CHANGELOG.md) and [docs/migration.md](./docs/migration.md).

## Documentation

- [Quick start](./docs/quickstart.md)
- [API reference](./docs/api-reference.md)
- [Migration (up to 1.6)](./docs/migration.md)
- [Best practices](./docs/best-practices.md)
- [Examples](./examples)
- [Contributing](./CONTRIBUTING.md)
- [Security](./SECURITY.md)
- [Code of Conduct](./CODE_OF_CONDUCT.md)

## Support

- Email: [support@pollax.ai](mailto:support@pollax.ai)
- Issues: [github.com/Pollax-ai/Pollax-SDK/issues](https://github.com/Pollax-ai/Pollax-SDK/issues)

## License

MIT — see [LICENSE](./LICENSE).
