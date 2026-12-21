import { AxiosRequestConfig } from 'axios';
import {
  Call,
  CallFilters,
  CallOperator,
  CallsPage,
  CreateCallParams,
  ExportCallsParams,
  ListCallsParams,
  LiveTranscript,
  TransferCallParams,
  TransferCallResult,
} from '../types';

/**
 * Options accepted on mutating requests.
 */
export interface RequestOptions {
  /**
   * Send `Idempotency-Key: <value>` so a retry of the same request with the
   * same body returns the cached response instead of double-charging /
   * double-dialing. Any UUID or unique string up to 255 chars works.
   * See https://docs.pollax.ai/api#idempotency for details.
   */
  idempotencyKey?: string;
}

function buildHeaders(opts?: RequestOptions): Record<string, string> | undefined {
  if (opts?.idempotencyKey) {
    return { 'Idempotency-Key': opts.idempotencyKey };
  }
  return undefined;
}

export class Calls {
  constructor(private request: <T = any>(config: AxiosRequestConfig) => Promise<T>) {}

  /**
   * Create a new voice call.
   *
   * @example
   * const call = await pollax.calls.create(
   *   { agent_id: 'agent_123', to_number: '+1234567890' },
   *   { idempotencyKey: `order-${orderId}` }
   * );
   */
  async create(params: CreateCallParams, options?: RequestOptions): Promise<Call> {
    return this.request<Call>({
      method: 'POST',
      url: '/api/v1/calls',
      data: params,
      headers: buildHeaders(options),
    });
  }

  /**
   * List all calls
   * 
   * @example
   * const calls = await pollax.calls.list({
   *   agent_id: 'agent_123',
   *   status: 'completed',
   * });
   */
  async list(params?: ListCallsParams): Promise<Call[]> {
    const res = await this.request<CallsPage | Call[]>({
      method: 'GET',
      url: '/api/v1/calls',
      params,
    });
    // The API returns { data, pagination }; unwrap to the array for convenience.
    return Array.isArray(res) ? res : (res?.data ?? []);
  }

  /**
   * List calls WITH pagination metadata (total / page / pageSize / totalPages).
   * Use for call-log views; takes every `CallFilters` filter, sorting and paging.
   *
   * @example
   * const { data, pagination } = await pollax.calls.listPage({ status: 'failed', page: 2 });
   */
  async listPage(params?: ListCallsParams): Promise<CallsPage> {
    const res = await this.request<CallsPage | Call[]>({
      method: 'GET',
      url: '/api/v1/calls',
      params,
    });
    if (Array.isArray(res)) {
      return {
        data: res,
        pagination: { total: res.length, page: 1, pageSize: res.length, totalPages: 1 },
      };
    }
    return res;
  }

  /**
   * Every call matching the filters, as CSV text. Long lists can take minutes,
   * so this has no time limit unless you pass one.
   *
   * @example
   * const csv = await pollax.calls.export({ campaign_id: 'c_1', timezone: 'Asia/Kolkata' });
   */
  async export(params?: ExportCallsParams, options: { timeout?: number } = {}): Promise<string> {
    return this.request<string>({
      method: 'GET',
      url: '/api/v1/calls/export',
      params,
      responseType: 'text',
      timeout: options.timeout ?? 0,
      maxContentLength: Infinity,
    });
  }

  /**
   * Get a single call by SID
   * 
   * @example
   * const call = await pollax.calls.retrieve('CA123456789');
   */
  async retrieve(callSid: string): Promise<Call> {
    return this.request<Call>({
      method: 'GET',
      url: `/api/v1/calls/${callSid}`,
    });
  }

  /**
   * End an active call
   * 
   * @example
   * await pollax.calls.end('CA123456789');
   */
  async end(callSid: string): Promise<Call> {
    return this.request<Call>({
      method: 'POST',
      url: `/api/v1/calls/${callSid}/end`,
    });
  }

  /**
   * List live in-flight calls (Redis-backed mid-call state).
   * Prefer this over repeatedly calling `list()` while calls are active.
   *
   * @example
   * const { count, data } = await pollax.calls.live({ limit: 100 });
   */
  async live(params?: { limit?: number }): Promise<{
    count: number;
    data: Array<{
      call_sid: string;
      tenant_id?: string;
      status: string;
      from_number?: string | null;
      to_number?: string | null;
      direction?: string | null;
      agent_id?: string | null;
      campaign_id?: string | null;
      updated_at?: string;
    }>;
    source?: string;
  }> {
    return this.request({
      method: 'GET',
      url: '/api/v1/calls/live',
      params,
    });
  }

  /**
   * Count live in-flight calls for the authenticated tenant.
   *
   * @example
   * const { count } = await pollax.calls.liveCount();
   */
  async liveCount(): Promise<{ count: number }> {
    return this.request({
      method: 'GET',
      url: '/api/v1/calls/live/count',
    });
  }

  /**
   * Transfer a live call to a phone number, a person on your team or a queue.
   *
   * @example
   * await pollax.calls.transfer('CA123456789', {
   *   to_number: '+1234567890',
   *   reason: 'Asked about fees',
   * });
   */
  async transfer(
    callSid: string,
    { to_number, ...params }: TransferCallParams,
  ): Promise<TransferCallResult> {
    return this.request<TransferCallResult>({
      method: 'POST',
      url: `/api/v1/calls/${callSid}/transfer`,
      data: { ...(to_number ? { to_external_number: to_number } : {}), ...params },
    });
  }

  /**
   * The finished call's transcript.
   *
   * @example
   * const { transcript } = await pollax.calls.getTranscript('CA123456789');
   */
  async getTranscript(callSid: string): Promise<{ transcript: string; messages: any[] }> {
    const { transcript } = (await this.retrieve(callSid)) as any;
    if (Array.isArray(transcript)) {
      return {
        transcript: transcript
          .map((m) => `${m.role ?? m.speaker ?? ''}: ${m.text ?? m.content ?? ''}`)
          .join('\n'),
        messages: transcript,
      };
    }
    return { transcript: transcript ?? '', messages: [] };
  }

  /** Where the call's recording is stored. Use `getRecordingAudio` for the sound itself. */
  async getRecording(callSid: string): Promise<{ url: string | null }> {
    return { url: ((await this.retrieve(callSid)) as any).recording_url ?? null };
  }

  /** The recording's audio bytes. */
  async getRecordingAudio(callSid: string): Promise<ArrayBuffer> {
    return this.request<ArrayBuffer>({
      method: 'GET',
      url: `/api/v1/calls/${callSid}/recording-audio`,
      responseType: 'arraybuffer',
      timeout: 120000,
    });
  }

  /** Lines spoken so far on a live call, from line `after` on. */
  async getLiveTranscript(callSid: string, params?: { after?: number }): Promise<LiveTranscript> {
    return this.request<LiveTranscript>({
      method: 'GET',
      url: `/api/v1/calls/${callSid}/live-transcript`,
      params,
    });
  }

  /** A microphone token so a person can join a live AI call. */
  async join(callSid: string, operator?: CallOperator): Promise<any> {
    return this.request({
      method: 'POST',
      url: `/api/v1/calls/${callSid}/join`,
      data: { operator },
    });
  }

  /** Hold the AI, hand the call back to it, or take the call over. */
  async control(
    callSid: string,
    action: 'hold' | 'resume' | 'takeover',
    operator?: CallOperator,
  ): Promise<any> {
    return this.request({
      method: 'POST',
      url: `/api/v1/calls/${callSid}/control`,
      data: { action, operator },
    });
  }

  /**
   * Totals for the calls matching the filters (made, answered, talk time).
   * `status` and `direction` are ignored: the answer counts each of them.
   */
  async statsSummary(params?: CallFilters): Promise<any> {
    return this.request({ method: 'GET', url: '/api/v1/calls/stats/summary', params });
  }

  /**
   * Best-effort post-call analysis (tries /analytics then /analysis).
   * Returns null if neither endpoint is available.
   */
  async getAnalysis(callSid: string): Promise<any | null> {
    for (const path of [
      `/api/v1/calls/${callSid}/analytics`,
      `/api/v1/calls/${callSid}/analysis`,
    ]) {
      try {
        const res = await this.request<any>({ method: 'GET', url: path });
        return res?.data ?? res?.analysis ?? res ?? null;
      } catch {
        // try next path
      }
    }
    return null;
  }

  /**
   * List call transfers (warm/cold handoffs) with optional filters + pagination.
   */
  async listTransfers(params?: Record<string, any>): Promise<any> {
    return this.request({
      method: 'GET',
      url: '/api/v1/calls/transfers',
      params,
    });
  }

  /**
   * Recent one-way broadcast history for the account.
   */
  async broadcastHistory(params?: { limit?: number }): Promise<any> {
    return this.request({
      method: 'GET',
      url: '/api/v1/calls/broadcast-history',
      params,
    });
  }
}
