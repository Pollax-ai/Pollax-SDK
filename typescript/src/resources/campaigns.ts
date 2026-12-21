import { AxiosRequestConfig } from 'axios';
import {
  BroadcastRecording,
  CallLine,
  CallLineFilters,
  CallLinesPage,
  Campaign,
  CampaignActivityPage,
  CampaignAnalytics,
  CampaignStats,
  CampaignTimeControls,
  CampaignsPage,
  ContactList,
  CreateCampaignParams,
  IncomingCallsPage,
  ListIncomingCallsParams,
  RerunFilter,
  RerunResult,
  StagedContacts,
  UpdateCampaignParams,
} from '../types';
import { RequestOptions } from './calls';
import { fileRequest } from '../files';

function buildHeaders(opts?: RequestOptions): Record<string, string> | undefined {
  if (opts?.idempotencyKey) {
    return { 'Idempotency-Key': opts.idempotencyKey };
  }
  return undefined;
}

export class Campaigns {
  constructor(private request: <T = any>(config: AxiosRequestConfig) => Promise<T>) {}

  /**
   * Create a new campaign.
   *
   * @example
   * const campaign = await pollax.campaigns.create(
   *   {
   *     name: 'Q1 Outreach Campaign',
   *     agent_id: 'agent_123',
   *     contacts: [
   *       { name: 'John Doe', phone: '+1234567890' },
   *       { name: 'Jane Smith', phone: '+0987654321' },
   *     ],
   *   },
   *   { idempotencyKey: 'q1-outreach-launch' }
   * );
   */
  async create(params: CreateCampaignParams, options?: RequestOptions): Promise<Campaign> {
    return this.request<Campaign>({
      method: 'POST',
      url: '/api/v1/campaigns',
      data: params,
      headers: buildHeaders(options),
    });
  }

  /**
   * List all campaigns
   * 
   * @example
   * const campaigns = await pollax.campaigns.list({ status: 'running' });
   */
  async list(params?: {
    status?: string;
    search?: string;
    limit?: number;
    offset?: number;
  }): Promise<Campaign[]> {
    return (await this.listPage(params)).campaigns;
  }

  /**
   * List campaigns with the total, for paging.
   *
   * @example
   * const { campaigns, total } = await pollax.campaigns.listPage({ limit: 20, offset: 20 });
   */
  async listPage(params?: {
    status?: string;
    search?: string;
    limit?: number;
    offset?: number;
  }): Promise<CampaignsPage> {
    const res = await this.request<any>({
      method: 'GET',
      url: '/api/v1/campaigns',
      params,
    });
    const campaigns = Array.isArray(res) ? res : (res?.campaigns ?? res?.data ?? []);
    return {
      campaigns,
      total: res?.total ?? campaigns.length,
      limit: res?.limit ?? campaigns.length,
      offset: res?.offset ?? 0,
    };
  }

  /**
   * Get a single campaign by ID
   * 
   * @example
   * const campaign = await pollax.campaigns.retrieve('campaign_123');
   */
  async retrieve(campaignId: string): Promise<Campaign> {
    return this.request<Campaign>({
      method: 'GET',
      url: `/api/v1/campaigns/${campaignId}`,
    });
  }

  /**
   * Update a campaign
   * 
   * @example
   * const campaign = await pollax.campaigns.update('campaign_123', {
   *   status: 'paused',
   * });
   */
  async update(campaignId: string, params: UpdateCampaignParams): Promise<Campaign> {
    return this.request<Campaign>({
      method: 'PUT',
      url: `/api/v1/campaigns/${campaignId}`,
      data: params,
    });
  }

  /**
   * Delete a campaign
   * 
   * @example
   * await pollax.campaigns.delete('campaign_123');
   */
  async delete(campaignId: string): Promise<{ success: boolean }> {
    return this.request({
      method: 'DELETE',
      url: `/api/v1/campaigns/${campaignId}`,
    });
  }

  /**
   * Start a campaign
   * 
   * @example
   * await pollax.campaigns.start('campaign_123');
   */
  async start(campaignId: string): Promise<Campaign> {
    return this.request<Campaign>({
      method: 'POST',
      url: `/api/v1/campaigns/${campaignId}/start`,
    });
  }

  /**
   * Pause a running campaign.
   *
   * By default only stops new dials. Pass `{ hangup_active: true }` to also
   * disconnect live / ringing legs (never-answered legs become `no_answer`).
   *
   * @example
   * await pollax.campaigns.pause('campaign_123');
   * await pollax.campaigns.pause('campaign_123', { hangup_active: true });
   */
  async pause(
    campaignId: string,
    params?: { hangup_active?: boolean },
  ): Promise<Campaign & { hangup?: any }> {
    return this.request({
      method: 'POST',
      url: `/api/v1/campaigns/${campaignId}/pause`,
      data: {
        hangup_active: params?.hangup_active === true,
      },
    });
  }

  /**
   * Hang up live / ringing campaign calls without pausing dialing.
   *
   * @example
   * await pollax.campaigns.hangupActive('campaign_123');
   */
  async hangupActive(campaignId: string): Promise<{
    campaign_id: string;
    attempted: number;
    results: Array<{
      call_sid: string;
      line_id: string;
      status: string;
      terminal_status?: string;
      connected?: boolean;
      error?: string;
    }>;
  }> {
    return this.request({
      method: 'POST',
      url: `/api/v1/campaigns/${campaignId}/hangup-active`,
    });
  }

  /**
   * Resume a paused campaign.
   *
   * @example
   * await pollax.campaigns.resume('campaign_123');
   */
  async resume(campaignId: string): Promise<Campaign> {
    return this.request<Campaign>({
      method: 'POST',
      url: `/api/v1/campaigns/${campaignId}/resume`,
    });
  }

  /**
   * Stop a campaign (mark it complete; no further calls are placed).
   *
   * @example
   * await pollax.campaigns.complete('campaign_123');
   */
  async complete(campaignId: string): Promise<Campaign> {
    return this.request<Campaign>({
      method: 'POST',
      url: `/api/v1/campaigns/${campaignId}/complete`,
    });
  }

  /**
   * Add a file of extra details (matched by phone number) to a campaign.
   * To create a campaign from a file, use `previewContacts` and then
   * `create({ contacts_upload_id })`.
   */
  async uploadContacts(campaignId: string, file: File | Buffer | Blob): Promise<any> {
    return this.request(
      fileRequest(`/api/v1/campaigns/${campaignId}/upload-data`, file, 'contacts.csv'),
    );
  }

  /**
   * Live totals for one campaign: contacts, calls made, answered, pickup rate.
   *
   * @example
   * const stats = await pollax.campaigns.getStats('campaign_123');
   */
  async getStats(campaignId: string): Promise<CampaignStats> {
    const campaign = await this.retrieve(campaignId);
    return (campaign.stats ?? {}) as CampaignStats;
  }

  /**
   * Everything the campaign's Analytics page shows: call outcomes, talk time,
   * status and hourly spread, replies to a broadcast, and how each caller
   * number is being answered (with its spam signal).
   *
   * @example
   * const { outcomes, number_health } = await pollax.campaigns.getAnalytics('campaign_123');
   */
  async getAnalytics(campaignId: string): Promise<CampaignAnalytics> {
    return this.request<CampaignAnalytics>({
      method: 'GET',
      url: `/api/v1/campaigns/${campaignId}/analytics`,
    });
  }

  /** Who did what and when: created, paused, settings changed, completed. */
  async getLogs(
    campaignId: string,
    params?: { limit?: number; offset?: number },
  ): Promise<CampaignActivityPage> {
    return this.request<CampaignActivityPage>({
      method: 'GET',
      url: `/api/v1/campaigns/${campaignId}/logs`,
      params,
    });
  }

  /** Totals across every campaign on the account. */
  async getOverview(): Promise<any> {
    return this.request({ method: 'GET', url: '/api/v1/campaigns/stats/overview' });
  }

  /**
   * Daily calling hours. A campaign has one time zone (India by default).
   *
   * @example
   * await pollax.campaigns.updateTimeControls('campaign_123', {
   *   daily_auto_start_enabled: true,
   *   daily_auto_start_time: '09:00',
   *   daily_hard_stop_enabled: true,
   *   daily_hard_stop_time: '21:00',
   *   timezone: 'Asia/Kolkata',
   * });
   */
  async updateTimeControls(campaignId: string, params: CampaignTimeControls): Promise<Campaign> {
    return this.request<Campaign>({
      method: 'PUT',
      url: `/api/v1/campaigns/${campaignId}/time-controls`,
      data: params,
    });
  }

  /** Automatic retries: on or off, how many times, when, and after which results. */
  async updateAutoRetry(campaignId: string, params: Record<string, any>): Promise<Campaign> {
    return this.request<Campaign>({
      method: 'PUT',
      url: `/api/v1/campaigns/${campaignId}/auto-retry`,
      data: params,
    });
  }

  /** Let the agent book a call back when the person asks for one. */
  async updateRescheduleSettings(
    campaignId: string,
    params: { call_rescheduling_enabled: boolean },
  ): Promise<Campaign> {
    return this.request<Campaign>({
      method: 'PUT',
      url: `/api/v1/campaigns/${campaignId}/reschedule-settings`,
      data: params,
    });
  }

  /**
   * List per-contact call lines for a campaign, with the same filters as the
   * dashboard: status, reason, phone, interaction level and broadcast reply.
   */
  async listCallLines(
    campaignId: string,
    params?: CallLineFilters & {
      limit?: number;
      offset?: number;
      sort?: 'phone_number' | 'status' | 'created_at' | 'updated_at';
      order?: 'asc' | 'desc';
    },
  ): Promise<CallLinesPage> {
    return this.request<CallLinesPage>({
      method: 'GET',
      url: `/api/v1/campaigns/${campaignId}/call-lines`,
      params,
    });
  }

  /**
   * Calls the campaign's contacts made back to you, with totals.
   *
   * @example
   * const { summary, calls } = await pollax.campaigns.listIncomingCalls('c_1', { reply: 'yes' });
   */
  async listIncomingCalls(
    campaignId: string,
    params?: ListIncomingCallsParams,
  ): Promise<IncomingCallsPage> {
    return this.request<IncomingCallsPage>({
      method: 'GET',
      url: `/api/v1/campaigns/${campaignId}/incoming-calls`,
      params,
    });
  }

  /** One contact's call line. */
  async getCallLine(campaignId: string, lineId: string): Promise<CallLine> {
    return this.request<CallLine>({
      method: 'GET',
      url: `/api/v1/campaigns/${campaignId}/call-lines/${lineId}`,
    });
  }

  /**
   * Every call line matching the filters, as CSV text. Large campaigns can take
   * minutes, so this has no time limit unless you pass one.
   */
  async exportCallLines(
    campaignId: string,
    params?: CallLineFilters & { timezone?: string },
    options: { timeout?: number } = {},
  ): Promise<string> {
    return this.request<string>({
      method: 'GET',
      url: `/api/v1/campaigns/${campaignId}/call-lines/export`,
      params,
      responseType: 'text',
      timeout: options.timeout ?? 0,
      maxContentLength: Infinity,
    });
  }

  /**
   * Preview which lines would be included in a selective re-run.
   */
  async rerunPreview(
    campaignId: string,
    params?: { filter?: RerunFilter; max_short_seconds?: number },
  ): Promise<any> {
    return this.request({
      method: 'GET',
      url: `/api/v1/campaigns/${campaignId}/rerun-preview`,
      params,
    });
  }

  /**
   * Create a new campaign from filtered lines of an existing one.
   */
  async rerun(
    campaignId: string,
    body: {
      filter?: RerunFilter;
      max_short_seconds?: number;
      name?: string;
      start_immediately?: boolean;
      /** Only these numbers, out of the ones the filter selects. */
      phone_numbers?: string[];
      agent_id?: string;
      phone_number_ids?: string[];
      /** `false` makes the re-run an AI agent call instead of the same broadcast. */
      keep_broadcast?: boolean;
    } = {},
  ): Promise<RerunResult> {
    return this.request<RerunResult>({
      method: 'POST',
      url: `/api/v1/campaigns/${campaignId}/rerun`,
      data: body,
    });
  }

  /**
   * Stage the re-run's contacts instead of calling them, so they can go into a
   * new campaign with different settings (`create({ contacts_upload_id })`).
   */
  async stageRerun(
    campaignId: string,
    body: { filter?: RerunFilter; max_short_seconds?: number; phone_numbers?: string[] } = {},
  ): Promise<StagedContacts> {
    return this.request<StagedContacts>({
      method: 'POST',
      url: `/api/v1/campaigns/${campaignId}/rerun-stage`,
      data: body,
    });
  }

  /**
   * Read a CSV/XLSX list before creating a campaign. Pass the returned
   * `upload_id` to `create({ contacts_upload_id })`.
   */
  async previewContacts(
    file: File | Buffer | Blob,
    options: { filename?: string; mode?: 'generic' | 'custom'; timeout?: number } = {},
  ): Promise<StagedContacts> {
    return this.request<StagedContacts>({
      ...fileRequest('/api/v1/campaigns/contacts/preview', file, options.filename || 'contacts.csv', {
        mode: options.mode,
      }),
      timeout: options.timeout ?? 120000,
    });
  }

  /** Lists already used on this account, to call again without uploading. */
  async listContactLists(params?: { limit?: number }): Promise<ContactList[]> {
    const res = await this.request<{ lists?: ContactList[] }>({
      method: 'GET',
      url: '/api/v1/campaigns/contacts/history',
      params,
    });
    return res?.lists ?? [];
  }

  /** Stage an earlier campaign's contacts for a new one. */
  async reuseContacts(params: {
    campaign_id: string;
    mode?: 'generic' | 'custom';
  }): Promise<StagedContacts> {
    return this.request<StagedContacts>({
      method: 'POST',
      url: '/api/v1/campaigns/contacts/from-campaign',
      data: params,
      timeout: 120000,
    });
  }

  /**
   * Store your own voice for a broadcast. `pcm` is raw 24 kHz mono 16-bit audio.
   * Pass the returned key as `broadcast.recording_pcm_key`.
   */
  async uploadBroadcastRecording(pcm: Buffer | Blob | ArrayBuffer): Promise<BroadcastRecording> {
    return this.request<BroadcastRecording>({
      method: 'POST',
      url: '/api/v1/campaigns/broadcast-recordings',
      data: pcm,
      headers: { 'Content-Type': 'application/octet-stream' },
      maxBodyLength: Infinity,
    });
  }
}
