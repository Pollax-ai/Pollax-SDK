import http from 'http';
import { AddressInfo } from 'net';
import { Pollax } from '../src';
import { version } from '../package.json';

interface Seen { method: string; path: string; headers: http.IncomingHttpHeaders; body: string }

let server: http.Server;
let pollax: Pollax;
let seen: Seen[] = [];
let replies: Record<string, any> = {};

beforeAll(async () => {
  server = http.createServer((req, res) => {
    const chunks: Buffer[] = [];
    req.on('data', (c) => chunks.push(c));
    req.on('end', () => {
      seen.push({ method: req.method!, path: req.url!, headers: req.headers, body: Buffer.concat(chunks).toString() });
      const reply = replies[`${req.method} ${req.url!.split('?')[0]}`];
      const isText = typeof reply === 'string';
      res.writeHead(reply === undefined ? 404 : 200, { 'Content-Type': isText ? 'text/csv' : 'application/json' });
      res.end(isText ? reply : JSON.stringify(reply ?? { error: 'No such route' }));
    });
  });
  await new Promise<void>((done) => server.listen(0, '127.0.0.1', done));
  pollax = new Pollax({ apiKey: 'sk_test', baseURL: `http://127.0.0.1:${(server.address() as AddressInfo).port}` });
});
afterAll(() => new Promise((done) => server.close(done)));
beforeEach(() => { seen = []; replies = {}; });

const sentJson = (i = 0) => JSON.parse(seen[i].body);
const query = (i = 0) => Object.fromEntries(new URL(seen[i].path, 'http://x').searchParams);

test('says which SDK version is calling', async () => {
  replies['GET /api/v1/agents'] = [];
  await pollax.agents.list();
  expect(seen[0].headers['user-agent']).toBe(`Pollax-SDK-TypeScript/${version}`);
});

test('creates an agent with the values the API accepts', async () => {
  replies['POST /api/v1/agents'] = { id: 'a1' };
  const agent = {
    name: 'Asha', system_prompt: 'You help parents.', provider: 'pollax', voice_provider: 'pollax',
    stt_provider: 'pollax', language: 'te-IN', welcome_message: 'Namaste', enable_call_recording: true,
  } as const;
  await pollax.agents.create(agent);
  expect(sentJson()).toEqual(agent);
});

describe('transferring a call', () => {
  beforeEach(() => {
    replies['POST /api/v1/calls/s1/transfer'] = { success: true, destination: { number: '+911' }, message: 'Transfer initiated.' };
  });

  test('sends a phone number under the name the API reads', async () => {
    const result = await pollax.calls.transfer('s1', { to_number: '+911' });
    expect(sentJson()).toEqual({ to_external_number: '+911' });
    expect(result.success).toBe(true);
  });

  test('can go to a person on the team, with a reason', async () => {
    await pollax.calls.transfer('s1', { to_agent_id: 'h1', reason: 'fees', transfer_type: 'warm' });
    expect(sentJson()).toEqual({ to_agent_id: 'h1', reason: 'fees', transfer_type: 'warm' });
  });
});

describe('knowledge.upload', () => {
  test('sends a file to the file address, named after the document', async () => {
    replies['POST /api/v1/knowledge/upload'] = { id: 'd1' };
    await pollax.knowledge.upload({ name: 'Fees 2027', file: Buffer.from('%PDF'), type: 'pdf', agent_id: 'a1' });
    expect(seen[0].path).toBe('/api/v1/knowledge/upload');
    expect(seen[0].headers['content-type']).toMatch(/^multipart\/form-data; boundary=/);
    expect(seen[0].body).toContain('name="file"; filename="Fees 2027.pdf"');
    expect(seen[0].body).toContain('name="agent_id"');
  });

  test('keeps an ending the name already has, or takes the file\'s own', async () => {
    replies['POST /api/v1/knowledge/upload'] = { id: 'd1' };
    await pollax.knowledge.upload({ name: 'fees.PDF', file: Buffer.from('x'), type: 'pdf' });
    await pollax.knowledge.upload({ name: 'Fees', file: new File(['x'], 'scan-01.docx') });
    expect(seen[0].body).toContain('filename="fees.PDF"');
    expect(seen[1].body).toContain('filename="Fees.docx"');
  });

  test('works without a global File, as on Node 18, and keeps a slash in the name readable', async () => {
    replies['POST /api/v1/knowledge/upload'] = { id: 'd1' };
    const { File: NodeFile } = globalThis as any;
    delete (globalThis as any).File;
    try {
      await pollax.knowledge.upload({ name: 'Fees A/B', file: Buffer.from('x'), type: 'md' });
    } finally {
      (globalThis as any).File = NodeFile;
    }
    expect(seen[0].body).toContain('filename="Fees A-B.md"');
  });

  test('sends a web address to the url address', async () => {
    replies['POST /api/v1/knowledge/url'] = { id: 'd1' };
    await pollax.knowledge.upload({ name: 'Fees', url: 'https://school.example/fees' });
    expect(sentJson()).toEqual({ url: 'https://school.example/fees', name: 'Fees' });
  });

  test('sends text as a text document', async () => {
    replies['POST /api/v1/knowledge'] = { id: 'd1' };
    await pollax.knowledge.upload({ name: 'Fees', content: 'Annual fee is 45,000.' });
    expect(sentJson()).toEqual({ name: 'Fees', content: 'Annual fee is 45,000.', type: 'txt' });
  });

  test('says so when there is nothing to upload', async () => {
    await expect(pollax.knowledge.upload({ name: 'Fees' })).rejects.toThrow('file, content or url');
    expect(seen).toHaveLength(0);
  });
});

test('filters, sorts, totals and exports the same calls', async () => {
  replies['GET /api/v1/calls'] = { data: [], pagination: { total: 0, page: 1, pageSize: 50, totalPages: 0 } };
  replies['GET /api/v1/calls/stats/summary'] = { total_calls: 0 };
  replies['GET /api/v1/calls/export'] = 'Date,Phone\n';
  const filters = { campaign_id: 'c1', created_from: '2026-12-21T00:00:00+05:30', duration_min: 10, transferred: true, is_callback: false };
  await pollax.calls.list({ ...filters, sort_by: 'duration', sort_dir: 'desc' });
  await pollax.calls.statsSummary(filters);
  expect(await pollax.calls.export({ ...filters, timezone: 'Asia/Kolkata' })).toBe('Date,Phone\n');
  const sent = { campaign_id: 'c1', created_from: '2026-12-21T00:00:00+05:30', duration_min: '10', transferred: 'true', is_callback: 'false' };
  expect(query(0)).toEqual({ ...sent, sort_by: 'duration', sort_dir: 'desc' });
  expect(query(1)).toEqual(sent);
  expect(query(2)).toEqual({ ...sent, timezone: 'Asia/Kolkata' });
});

test('starts a broadcast call without an agent', async () => {
  replies['POST /api/v1/calls'] = { call_sid: 's1', livemode: false };
  const call = await pollax.calls.create({ to_number: '+911', broadcast: { message: 'School is closed today.', language: 'en-IN' } });
  expect(sentJson()).toEqual({ to_number: '+911', broadcast: { message: 'School is closed today.', language: 'en-IN' } });
  expect(call.livemode).toBe(false);
});

test('lists the calls a campaign\'s contacts made back', async () => {
  const page = { summary: { total: 1, callers: 1 }, calls: [{ id: 'x', outcome: 'answered' }], total: 1, limit: 20, offset: 0 };
  replies['GET /api/v1/campaigns/c1/incoming-calls'] = page;
  expect(await pollax.campaigns.listIncomingCalls('c1', { outcome: 'answered', reply: 'yes', limit: 20 })).toEqual(page);
  expect(query()).toEqual({ outcome: 'answered', reply: 'yes', limit: '20' });
});

test('filters call lines by why a call was not answered', async () => {
  replies['GET /api/v1/campaigns/c1/call-lines'] = { call_lines: [{ id: 'l1', reason: 'not_reachable' }], total: 1, limit: 50, offset: 0 };
  const { call_lines } = await pollax.campaigns.listCallLines('c1', { reason: 'not_reachable' });
  expect(query()).toEqual({ reason: 'not_reachable' });
  expect(call_lines[0].reason).toBe('not_reachable');
});

test('sets what a number does with incoming calls', async () => {
  replies['GET /api/v1/phone-numbers/incoming-messages'] = [{ campaign_id: 'c1', name: 'Admissions' }];
  replies['POST /api/v1/phone-numbers/incoming-settings'] = { updated: 1, incoming_settings: { mode: 'message' }, problems: [] };
  const [message] = await pollax.phoneNumbers.listIncomingMessages();
  const setting = { phone_number_ids: ['n1'], mode: 'message', message: { campaign_id: message.campaign_id, collect_input: true } } as const;
  expect((await pollax.phoneNumbers.updateIncomingSettings(setting)).updated).toBe(1);
  expect(sentJson(1)).toEqual(setting);
});

test('reads API keys from the server\'s { apiKeys } answer', async () => {
  replies['GET /api/v1/api-keys'] = { apiKeys: [{ id: 'k1', name: 'CRM', key_prefix: 'sk_live_ab' }] };
  replies['POST /api/v1/api-keys'] = { id: 'k2', name: 'CRM', mode: 'test', apiKey: 'sk_test_full', keyPrefix: 'sk_test_fu' };
  expect((await pollax.apiKeys.list())[0].name).toBe('CRM');
  const made = await pollax.apiKeys.create({ name: 'CRM', mode: 'test' });
  expect(made.key).toBe('sk_test_full');
  expect(made.key_prefix).toBe('sk_test_fu');
  expect(sentJson(1)).toEqual({ name: 'CRM', mode: 'test' });
});
