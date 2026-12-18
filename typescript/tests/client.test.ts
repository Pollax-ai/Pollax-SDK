import http from 'http';
import { AddressInfo } from 'net';
import { Pollax, PollaxError } from '../src';

interface Seen { method: string; path: string; type: string; body: Buffer }

let server: http.Server;
let pollax: Pollax;
let seen: Seen[] = [];
let replies: Record<string, { status?: number; type?: string; body: any }> = {};

beforeAll(async () => {
  server = http.createServer((req, res) => {
    const chunks: Buffer[] = [];
    req.on('data', (c) => chunks.push(c));
    req.on('end', () => {
      seen.push({
        method: req.method!, path: req.url!,
        type: String(req.headers['content-type'] || ''), body: Buffer.concat(chunks),
      });
      const reply = replies[`${req.method} ${req.url!.split('?')[0]}`] ?? { status: 404, body: { error: 'No such route' } };
      res.writeHead(reply.status ?? 200, { 'Content-Type': reply.type ?? 'application/json' });
      res.end(reply.type ? reply.body : JSON.stringify(reply.body));
    });
  });
  await new Promise<void>((done) => server.listen(0, '127.0.0.1', done));
  pollax = new Pollax({ apiKey: 'sk_test', baseURL: `http://127.0.0.1:${(server.address() as AddressInfo).port}` });
});
afterAll(() => new Promise((done) => server.close(done)));
beforeEach(() => { seen = []; replies = {}; });

const campaign = { id: 'c1', name: 'Admissions', status: 'paused', stats: { calls_made: 10, pickup_rate: 40 } };

test('lists campaigns from the server\'s { campaigns, total } answer', async () => {
  replies['GET /api/v1/campaigns'] = { body: { campaigns: [campaign], total: 31, limit: 1, offset: 0 } };
  expect(await pollax.campaigns.list()).toEqual([campaign]);
  expect(await pollax.campaigns.listPage({ limit: 1 })).toMatchObject({ total: 31, campaigns: [campaign] });
  expect(seen[1].path).toBe('/api/v1/campaigns?limit=1');
});

test('reads campaign stats from the campaign itself', async () => {
  replies['GET /api/v1/campaigns/c1'] = { body: campaign };
  expect(await pollax.campaigns.getStats('c1')).toEqual(campaign.stats);
});

test('sends call line filters and returns the CSV as text', async () => {
  replies['GET /api/v1/campaigns/c1/call-lines'] = { body: { call_lines: [], total: 0, limit: 20, offset: 40 } };
  replies['GET /api/v1/campaigns/c1/call-lines/export'] = { type: 'text/csv', body: 'Phone,Status\n+911,completed\n' };
  await pollax.campaigns.listCallLines('c1', { limit: 20, offset: 40, reply: 'yes' });
  expect(seen[0].path).toBe('/api/v1/campaigns/c1/call-lines?limit=20&offset=40&reply=yes');
  expect(await pollax.campaigns.exportCallLines('c1', { status: 'completed' })).toBe('Phone,Status\n+911,completed\n');
});

test('uploads a Buffer as a real file with the right content type', async () => {
  replies['POST /api/v1/campaigns/contacts/preview'] = { body: { upload_id: 'u1', row_count: 1, columns: ['phone'] } };
  const staged = await pollax.campaigns.previewContacts(Buffer.from('phone\n+911\n'), { filename: 'list.csv', mode: 'custom' });
  expect(staged.upload_id).toBe('u1');
  expect(seen[0].type).toMatch(/^multipart\/form-data; boundary=/);
  expect(seen[0].body.toString()).toContain('name="file"; filename="list.csv"');
  expect(seen[0].body.toString()).toContain('phone\n+911\n');
  expect(seen[0].body.toString()).toContain('name="mode"');
});

test('sends a broadcast recording byte for byte', async () => {
  replies['POST /api/v1/campaigns/broadcast-recordings'] = { body: { recording_pcm_key: 'k', duration_ms: 1, sample_rate: 24000 } };
  const pcm = Buffer.from([0, 255, 1, 128]);
  await pollax.campaigns.uploadBroadcastRecording(pcm);
  expect(seen[0].type).toBe('application/octet-stream');
  expect(seen[0].body.equals(pcm)).toBe(true);
});

test('clones a voice at the real address, as audio_file', async () => {
  replies['POST /api/v1/voice-cloning/clone'] = { body: { id: 'v1', name: 'P' } };
  replies['GET /api/v1/voice-cloning/list'] = { body: { voices: [{ id: 'v1' }], total: 1 } };
  await pollax.voiceCloning.create({ name: 'P', audio_files: [Buffer.from('abc')], consent_file: Buffer.from('yes'), consent_confirmed: true });
  const body = seen[0].body.toString();
  expect(body).toContain('name="audio_file"');
  expect(body).toContain('name="consent_file"');
  expect(body).toMatch(/name="consent_confirmed"\r\n\r\ntrue/);
  expect(await pollax.voiceCloning.list()).toEqual([{ id: 'v1' }]);
});

test('finds numbers to buy by the digits they contain', async () => {
  replies['GET /api/v1/phone-numbers/catalog'] = { body: { numbers: [{ e164: '+919429494001' }, { e164: '+918012345678' }] } };
  const found = await pollax.phoneNumbers.search({ country_code: 'IN', contains: '9429' });
  expect(found.map((n) => n.phone_number)).toEqual(['+919429494001']);
});

test('reads a call\'s transcript and recording from the call', async () => {
  replies['GET /api/v1/calls/s1'] = { body: { transcript: [{ role: 'agent', text: 'Hello' }, { role: 'caller', text: 'Hi' }], recording_url: 'https://r' } };
  expect((await pollax.calls.getTranscript('s1')).transcript).toBe('agent: Hello\ncaller: Hi');
  expect(await pollax.calls.getRecording('s1')).toEqual({ url: 'https://r' });
});

test('updates a call-back and returns it', async () => {
  replies['PATCH /api/v1/callbacks/b1'] = { body: { success: true, data: { id: 'b1', status: 'cancelled' } } };
  expect(await pollax.callbacks.update('b1', { status: 'cancelled' })).toEqual({ id: 'b1', status: 'cancelled' });
});

test('shows the server\'s message when a CSV or audio request fails', async () => {
  replies['GET /api/v1/campaigns/c1/call-lines/export'] = { status: 409, body: { error: 'Campaign is busy' } };
  replies['GET /api/v1/calls/s1/recording-audio'] = { status: 404, body: { error: 'No recording available for this call' } };
  await expect(pollax.campaigns.exportCallLines('c1')).rejects.toThrow('Campaign is busy');
  await expect(pollax.calls.getRecordingAudio('s1')).rejects.toThrow('No recording available for this call');
  await expect(pollax.calls.getRecordingAudio('s1')).rejects.toBeInstanceOf(PollaxError);
});
