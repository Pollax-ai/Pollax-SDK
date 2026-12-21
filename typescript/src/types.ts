/** Known values, plus any the API adds later. */
type Known<T extends string> = T | (string & {});

/**
 * Agent configuration and types
 */

/** `pollax` is Pollax's own voice AI, and what the dashboard uses. */
export type LlmProvider = Known<'pollax' | 'openai' | 'anthropic' | 'gemini' | 'ollama'>;
export type VoiceProvider = Known<'pollax' | 'elevenlabs' | 'openai' | 'google' | 'cartesia'>;
export type SttProvider = Known<'pollax' | 'deepgram' | 'whisper' | 'google' | 'gladia'>;

export interface Agent {
  id: string;
  name: string;
  description?: string;
  /** Left out by `agents.list`. Use `agents.retrieve` to read it. */
  system_prompt: string;
  provider: LlmProvider;
  model: string;
  voice_provider?: VoiceProvider;
  voice_id?: string;
  stt_provider?: SttProvider;
  /** The language the agent replies in, such as `te-IN`. */
  reply_language?: string;
  temperature?: number;
  max_tokens?: number;
  is_active: boolean;
  tenant_id: string;
  config?: Record<string, any>;
  knowledge_base_ids?: string[];
  created_at: string;
  updated_at: string;
  calls_count?: number;
  success_rate?: string;
  avg_duration?: string;
  [key: string]: any;
}

export interface CreateAgentParams {
  name: string;
  system_prompt: string;
  description?: string;
  provider?: LlmProvider;
  model?: string;
  voice_provider?: VoiceProvider;
  voice_id?: string;
  stt_provider?: SttProvider;
  /** The language the agent speaks, such as `te-IN`. */
  language?: string;
  /** The first thing the agent says. */
  welcome_message?: string;
  temperature?: number;
  max_tokens?: number;
  config?: Record<string, any>;
  /** Any other agent setting the API takes, such as `enable_call_recording`. */
  [key: string]: any;
}

export interface UpdateAgentParams {
  name?: string;
  description?: string;
  system_prompt?: string;
  provider?: LlmProvider;
  model?: string;
  voice_provider?: VoiceProvider;
  voice_id?: string;
  welcome_message?: string;
  is_active?: boolean;
  config?: Record<string, any>;
  knowledge_base_ids?: string[];
  [key: string]: any;
}

export interface ListAgentsParams {
  is_active?: boolean;
  skip?: number;
  limit?: number;
}

/**
 * Call types
 */

/**
 * Call lifecycle status. Matches values emitted by the Pollax backend.
 * Note: 1.0.0 incorrectly used hyphenated values ('in-progress','no-answer')
 * and 'queued' — corrected in 1.1.0 to mirror server emission.
 */
export type CallStatus = Known<
  | 'initiated'
  | 'ringing'
  | 'in_progress'
  | 'completed'
  | 'failed'
  | 'busy'
  | 'no_answer'
  | 'voicemail'
  | 'transferred'
  | 'canceled'
>;

export interface Call {
  call_sid: string;
  /** Null when no agent took the call, such as a number that plays a message. */
  agent_id: string | null;
  to_number: string;
  from_number?: string;
  status: CallStatus;
  direction: 'inbound' | 'outbound';
  duration?: number;
  start_time?: string;
  end_time?: string;
  recording_url?: string;
  transcript?: string;
  metadata?: Record<string, any>;
  created_at: string;
  agent_name?: string;
  /** False for a simulated call made with a `sk_test_` key. */
  livemode?: boolean;
  /** Set by `calls.list`. */
  transferred?: boolean;
  /** Set by `calls.list`: the call was a call-back the person asked for. */
  is_callback?: boolean;
  [key: string]: any;
}

export interface CreateCallParams {
  /** Needed unless you send `broadcast` or `announcement_message`. */
  agent_id?: string;
  to_number: string;
  from_number?: string;
  metadata?: Record<string, any>;
  /** Leave a voicemail if an answering machine is detected (overrides the agent default). */
  enable_voicemail?: boolean;
  /** Message to leave on voicemail. Falls back to the agent's configured message when omitted. */
  voicemail_message?: string;
  /**
   * One-way announcement: when a human answers, speak this message (rendered
   * with `variables`) and hang up — no AI conversation. For reminders/alerts.
   */
  announcement_message?: string;
  /** A one-way message with its own voice and settings, instead of an AI conversation. */
  broadcast?: string | BroadcastConfig;
  /** Variables substituted into announcement_message / agent prompts (e.g. {name}). */
  variables?: Record<string, any>;
}

/** Which calls to list, total or export. All three read the same filters. */
export interface CallFilters {
  agent_id?: string;
  campaign_id?: string;
  status?: CallStatus;
  direction?: 'inbound' | 'outbound';
  /** ISO date (YYYY-MM-DD) lower bound on created_at. */
  date_from?: string;
  /** ISO date (YYYY-MM-DD) upper bound on created_at. */
  date_to?: string;
  /** From this exact time on, with its zone: `2026-12-21T00:00:00+05:30`. */
  created_from?: string;
  /** Before this exact time, with its zone. */
  created_before?: string;
  /** Talk time in whole seconds, at least. */
  duration_min?: number;
  /** Talk time in whole seconds, at most. */
  duration_max?: number;
  transferred?: boolean;
  /** Only call-backs people asked for, or only other calls. */
  is_callback?: boolean;
  /** Leave out calls the phone network refused to connect. */
  hide_refused?: boolean;
  /** Free-text match on number / agent name. */
  search?: string;
}

export interface CallSorting {
  sort_by?: 'date' | 'direction' | 'agent' | 'phone' | 'duration' | 'status' | 'cost';
  sort_dir?: 'asc' | 'desc';
}

export interface ExportCallsParams extends CallFilters, CallSorting {
  /** Zone for the dates in the file, such as `Asia/Kolkata`. */
  timezone?: string;
  /** Columns to keep, separated by commas. All of them when left out. */
  columns?: string;
}

/** Where to send a live call. Give a number, a person on the team, or a queue. */
export interface TransferCallParams {
  /** Phone number to connect. */
  to_external_number?: string;
  /** Same as `to_external_number`. */
  to_number?: string;
  /** A person from your human agents. */
  to_agent_id?: string;
  /** Same as `to_agent_id`. */
  human_agent_id?: string;
  queue_name?: string;
  /** Use the queue even when a number is set on the agent. */
  prefer_queue?: boolean;
  reason?: string;
  /** `warm` tells the person about the call before connecting them. */
  transfer_type?: 'cold' | 'warm';
}

export interface TransferCallResult {
  success: boolean;
  message?: string;
  destination?: { number?: string; [key: string]: any };
  [key: string]: any;
}

export interface ListCallsParams extends CallFilters, CallSorting {
  skip?: number;
  limit?: number;
  page?: number;
}

/** A page of calls with pagination metadata. */
export interface CallsPage {
  data: Call[];
  pagination: {
    total: number;
    page: number;
    pageSize: number;
    totalPages: number;
  };
}

/**
 * Campaign types
 */

export type CampaignStatus =
  | 'draft' | 'scheduled' | 'running' | 'paused' | 'completed' | 'cancelled' | 'failed';

/**
 * One person to call. Extra columns fill `{placeholders}` in a broadcast and
 * reach the agent as caller details.
 */
export interface CampaignContact {
  /** Send `phone` or `phone_number`. */
  phone?: string;
  phone_number?: string;
  name?: string;
  email?: string;
  metadata?: Record<string, any>;
  [column: string]: any;
}

export interface CampaignStats {
  total_calls: number;
  completed: number;
  failed: number;
  pending: number;
  in_progress: number;
  busy: number;
  no_answer: number;
  /** Calls the network accepted. */
  calls_made: number;
  answered_calls: number;
  pickup_rate: number | null;
  /** Answered, then ended within `quick_hangup_seconds`. */
  quick_hangup: number;
  quick_hangup_seconds: number;
  total_duration: number;
  total_cost: number;
  [key: string]: any;
}

export interface Campaign {
  id: string;
  name: string;
  agent_id?: string;
  agent_name?: string;
  status: CampaignStatus;
  scheduled_time?: string;
  contacts: CampaignContact[];
  total_contacts: number;
  completed_calls: number;
  successful_calls: number;
  failed_calls: number;
  calls_made?: number;
  pending_calls?: number;
  in_progress_calls?: number;
  phone_number_id?: string;
  phone_number_ids?: string[];
  phone_numbers_display?: string[];
  concurrent_calls_limit?: number;
  broadcast_config?: BroadcastConfig | null;
  timezone?: string;
  /** Only on `retrieve`. */
  stats?: CampaignStats;
  tenant_id: string;
  created_at: string;
  updated_at: string;
  [key: string]: any;
}

export interface CampaignsPage {
  campaigns: Campaign[];
  total: number;
  limit: number;
  offset: number;
}

/** A one-way message, instead of an AI conversation. */
export interface BroadcastConfig {
  /** Text to speak. `{column}` placeholders need `mode: 'custom'`. */
  message?: string;
  language?: string;
  /** 0.5 to 2. */
  speed?: number;
  mode?: 'generic' | 'custom';
  /** A stock voice, or one of your cloned voices. */
  voice_id?: string;
  /** Your own recording, from `campaigns.uploadBroadcastRecording`. */
  recording_pcm_key?: string;
  recording_duration_ms?: number;
  /** Listen for a yes/no or a key press after the message. */
  collect_input?: boolean;
  /** Seconds to wait for the reply (2 to 60). */
  reply_wait_sec?: number;
  accept_yes?: boolean;
  accept_key?: boolean;
  [key: string]: any;
}

export interface CampaignTimeControls {
  daily_auto_start_enabled?: boolean;
  /** "09:00" */
  daily_auto_start_time?: string;
  daily_hard_stop_enabled?: boolean;
  /** "21:00" */
  daily_hard_stop_time?: string;
  /** IANA name. Campaigns use India time unless you say otherwise. */
  timezone?: string;
}

export interface CreateCampaignParams extends CampaignTimeControls {
  name: string;
  agent_id?: string;
  /** One caller number. */
  phone_number_id?: string;
  /** Several caller numbers, used in turn. */
  phone_number_ids?: string[];
  scheduled_time?: string;
  /** Defaults to true. Set false together with `scheduled_time`. */
  start_immediately?: boolean;
  /** Up to 5,000 people. For more, upload a file and send `contacts_upload_id`. */
  contacts?: CampaignContact[];
  /** From `previewContacts`, `reuseContacts` or `stageRerun`. */
  contacts_upload_id?: string;
  /** Calls at the same time. */
  concurrent_calls_limit?: number;
  rate_limit_per_second?: number;
  broadcast?: BroadcastConfig;
  broadcast_mode?: 'generic' | 'custom';
  auto_retry_enabled?: boolean;
  max_retry_attempts?: number;
  retry_schedule?: 'immediate' | 'nextday' | 'scheduled_time' | string;
  retry_delay_days?: number;
  retry_delay_hours?: number;
  retry_on?: { failed?: boolean; busy?: boolean; no_answer?: boolean; voicemail?: boolean };
  call_rescheduling_enabled?: boolean;
  /** Pause by itself when too many calls fail. */
  circuit_breaker_enabled?: boolean;
  circuit_breaker_threshold_pct?: number;
  circuit_breaker_window_seconds?: number;
  circuit_breaker_min_calls?: number;
  /** Leave a voicemail on every call where an answering machine is detected. */
  enable_voicemail?: boolean;
  /** Voicemail message for the campaign. Falls back to the agent's configured message. */
  voicemail_message?: string;
  /** Older form of `broadcast`. */
  announcement_message?: string;
  [key: string]: any;
}

export type UpdateCampaignParams = Partial<
  Omit<CreateCampaignParams, 'start_immediately' | 'contacts_upload_id'>
> & { status?: CampaignStatus };

export interface StagedContacts {
  upload_id: string;
  row_count: number;
  columns: string[];
  sample_rows?: Array<Record<string, any>>;
  file_name?: string;
  [key: string]: any;
}

export interface ContactList {
  campaign_id: string;
  campaign_name: string;
  file_name?: string | null;
  total_contacts: number;
  created_at: string;
  [key: string]: any;
}

export interface BroadcastRecording {
  recording_pcm_key: string;
  duration_ms: number;
  sample_rate: number;
}

export type BroadcastReply = 'yes' | 'no' | 'key' | 'no_reply';

/** Why a call was not answered. */
export type CallReason = 'wrong_number' | 'busy' | 'not_reachable' | 'no_answer' | 'not_connected';

export interface CallLineFilters {
  status?: string;
  reason?: CallReason;
  interaction?: string;
  phone?: string;
  reply?: BroadcastReply;
}

export interface CallLine {
  id: string;
  campaign_id: string;
  phone_number: string;
  contact_name?: string | null;
  contact_data?: Record<string, any>;
  status: string;
  duration: number;
  called_at?: string | null;
  call_sid?: string | null;
  recording_url?: string | null;
  /** Null when it was answered, or not called yet. */
  reason?: CallReason | null;
  reply?: BroadcastReply | null;
  reply_text?: string | null;
  [key: string]: any;
}

export interface ListIncomingCallsParams {
  outcome?: 'answered' | 'not_answered' | 'in_progress';
  reply?: BroadcastReply;
  /** Digits anywhere in the caller's number. */
  phone?: string;
  /** Up to 100. 20 when left out; 0 returns the summary alone. */
  limit?: number;
  offset?: number;
}

/** Calls a campaign's contacts made to you within 7 days of your call. */
export interface IncomingCallsPage {
  summary: {
    total: number;
    /** Different people. */
    callers: number;
    answered: number;
    not_answered: number;
    in_progress: number;
    /** Answered, then ended within `early_end_seconds`. */
    ended_early: number;
    early_end_seconds: number;
    answer_rate: number;
    replies: { yes: number; no: number; key: number; no_reply: number };
  };
  calls: Array<{
    id: string;
    call_sid: string;
    from_number: string;
    to_number: string;
    contact_name: string | null;
    outcome: 'answered' | 'not_answered' | 'in_progress';
    duration: number;
    reply: BroadcastReply | null;
    reply_text: string | null;
    recording_url: string | null;
    created_at: string;
  }>;
  total: number;
  limit: number;
  offset: number;
}

export interface CallLinesPage {
  call_lines: CallLine[];
  total: number;
  limit: number;
  offset: number;
}

export interface CampaignAnalytics {
  outcomes: Record<string, any>;
  talk_time: Record<string, any>;
  status_distribution: Array<{ status: string; count: string | number; percentage: string | number }>;
  hourly_distribution: Array<{ hour: string | number; count: string | number }>;
  /** Per caller number: dialled, answered, pickup rate and spam signal. */
  number_health: Array<Record<string, any>>;
  /** Null when the campaign does not listen for replies. */
  broadcast_replies: null | {
    yes: number;
    no: number;
    key: number;
    no_reply: number;
    heard: number;
    yes_rate: number;
    [key: string]: any;
  };
  [key: string]: any;
}

export interface CampaignActivityPage {
  logs: Array<{
    id: string;
    action: string;
    description: string;
    created_at: string;
    initiated_by: 'user' | 'system';
    [key: string]: any;
  }>;
  total: number;
}

/** Which contacts a re-run calls. */
export type RerunFilter =
  | 'not_meaningfully_completed' | 'not_picked' | 'short_answered' | 'failed' | 'all'
  // Broadcasts that listen for a reply:
  | 'replied_interested' | 'replied_yes' | 'pressed_key' | 'replied_no' | 'no_reply'
  | (string & {});

export interface RerunResult {
  campaign: Campaign;
  source_campaign_id: string;
  selected_count: number;
  filter: string;
  [key: string]: any;
}

/** The person stepping into a live call, as the transcript should name them. */
export interface CallOperator {
  ref?: string;
  name?: string;
}

export interface LiveTranscript {
  call_sid: string;
  lines: Array<{ seq: number; role: string; text: string; at?: string }>;
  next: number;
  ended: boolean;
  end_status: string | null;
}

export interface Callback {
  id: string;
  status: string;
  due_at: string;
  reason?: string | null;
  contact_name?: string | null;
  [key: string]: any;
}

export interface CallbacksPage {
  data: Callback[];
  counts: Record<string, any>;
  pagination: { total: number; limit: number; offset: number };
}

/**
 * Knowledge Base types
 */

export interface KnowledgeDocument {
  id: string;
  name: string;
  type: 'pdf' | 'txt' | 'docx' | 'url';
  content?: string;
  url?: string;
  chunks_count: number;
  status: 'processing' | 'ready' | 'failed';
  tenant_id: string;
  created_at: string;
}

/** Give one of `file`, `url` or `content`. */
export interface UploadDocumentParams {
  name: string;
  file?: File | Buffer | Blob;
  content?: string;
  url?: string;
  /** The kind of file, when neither `name` nor the file has an ending. */
  type?: 'pdf' | 'txt' | 'md' | 'docx' | 'url';
  agent_id?: string;
}

export interface CreateKnowledgeParams {
  name: string;
  content: string;
  type?: 'pdf' | 'txt' | 'docx' | 'url';
  agent_id?: string;
}

export interface AddKnowledgeUrlParams {
  url: string;
  name?: string;
  agent_id?: string;
}

export interface UploadKnowledgeFileParams {
  filename?: string;
  name?: string;
  agent_id?: string;
}

/**
 * Analytics types
 */

export interface DashboardStats {
  total_calls: number;
  active_agents: number;
  /** Percentage of calls that were completed. */
  success_rate: number;
  /** Seconds. */
  avg_duration: number;
  calls_by_status: Record<string, number>;
  period?: string;
  inbound_calls?: number;
  outbound_calls?: number;
  transferred_calls?: number;
  /** Percentage of calls passed to a person. */
  transfer_rate?: number;
  /** Difference from the period before, as text such as "+12%". */
  changes?: Record<string, string>;
}

export interface CallVolumeData {
  period: string;
  data: Array<{
    timestamp: string;
    count: number;
  }>;
}

/**
 * Integration types
 */

export type IntegrationType = Known<
  | 'onesaz' | 'salesforce' | 'hubspot' | 'zoho' | 'pipedrive' | 'freshsales' | 'leadsquared'
  | 'twilio' | 'slack' | 'zapier' | 'webhook'
>;

export interface Integration {
  id: string;
  name: string;
  type: IntegrationType;
  config: Record<string, any>;
  is_active: boolean;
  tenant_id: string;
  created_at: string;
  updated_at: string;
}

export interface CreateIntegrationParams {
  name: string;
  type: IntegrationType;
  config: Record<string, any>;
}

/**
 * Phone Number types
 */

export interface PhoneNumber {
  id: string;
  phone_number: string;
  country_code: string;
  capabilities: {
    voice: boolean;
    sms: boolean;
  };
  is_active: boolean;
  tenant_id: string;
  created_at: string;
  agent_id?: string | null;
  auto_renew?: boolean;
  status?: string;
  /** What the number does with incoming calls. Null: the AI agent answers. */
  incoming_settings?: Record<string, any> | null;
}

/** A campaign message a number can play to callers. */
export interface IncomingMessage {
  campaign_id: string;
  name: string;
  created_at: string;
  /** Null when the message is your own recording. */
  text: string | null;
  is_recording: boolean;
  collect_input: boolean;
  accept_yes: boolean;
  accept_key: boolean;
  reply_wait_sec: number | null;
}

export interface IncomingSettingsParams {
  /** Up to 100 of your numbers. */
  phone_number_ids: readonly string[];
  /**
   * `agent`: the assigned AI agent answers. `message`: play a campaign's
   * message. `forward`: connect another phone. `log`: only record the call.
   */
  mode: 'agent' | 'message' | 'forward' | 'log';
  /** For `message`. `campaign_id` comes from `listIncomingMessages`. */
  message?: {
    campaign_id: string;
    collect_input?: boolean;
    accept_yes?: boolean;
    accept_key?: boolean;
    reply_wait_sec?: number;
  };
  /** For `forward`, or with `forward_on_key`. `limit` is calls forwarded at once (1 to 20). */
  forward?: { to: string; limit?: number };
  /** With `message`: connect callers who press a key. */
  forward_on_key?: boolean;
  /** With `message`: call back people whose call dropped. */
  call_back?: boolean;
}

export interface IncomingSettingsResult {
  updated: number;
  incoming_settings: Record<string, any> | null;
  /** Numbers saved, but not open to callers yet. */
  problems: Array<{ phone_number: string; error: string }>;
}

export interface SearchPhoneNumbersParams {
  country_code?: string;
  area_code?: string;
  contains?: string;
  limit?: number;
}

export interface UpdatePhoneNumberParams {
  auto_renew?: boolean;
  agent_id?: string | null;
  [key: string]: any;
}

export interface AssignPhoneNumberParams {
  agent_id: string;
}

export interface ProvisionPhoneNumberParams {
  inbound_provider?: string;
  [key: string]: any;
}

export interface NumberRequest {
  id?: string;
  status?: string;
  name?: string;
  email?: string;
  phone?: string;
  note?: string;
  created_at?: string;
  [key: string]: any;
}

export interface NumberRequestParams {
  name?: string;
  email?: string;
  phone?: string;
  note?: string;
  requested_via?: string;
  [key: string]: any;
}

/**
 * Wallet types
 */

export interface WalletBalance {
  balance_inr?: number;
  balance_paise?: number;
  currency?: string;
  [key: string]: any;
}

export interface WalletLedgerParams {
  limit?: number;
  page?: number;
}

export interface WalletLedgerPage {
  data?: any[];
  pagination?: Record<string, any> | null;
  [key: string]: any;
}

/**
 * TTS / broadcast types
 */

export interface BroadcastPreviewParams {
  text: string;
  language?: string;
  speed?: number;
  resolved?: boolean;
}

export interface BroadcastPreviewResult {
  audio_url?: string;
  url?: string;
  [key: string]: any;
}

/**
 * API Key types
 */

export interface ApiKey {
  id: string;
  name: string;
  key_prefix: string;
  last_used_at?: string;
  is_active: boolean;
  created_at: string;
}

export interface CreateApiKeyParams {
  name: string;
  /** `test` makes a `sk_test_` key, whose calls are simulated and free. */
  mode?: 'live' | 'test';
  expiresInDays?: number;
  permissions?: string[];
}

/**
 * Voice Cloning types
 */

export interface VoiceProfile {
  id: string;
  name: string;
  description?: string;
  voice_id: string;
  provider: string;
  gender?: 'male' | 'female' | null;
  status: 'training' | 'ready' | 'failed' | string;
  tenant_id: string;
  created_at: string;
  [key: string]: any;
}

export interface CreateVoiceProfileParams {
  name: string;
  description?: string;
  /** The voice recording. Pollax clones from the first file. */
  audio_files: Array<File | Buffer | Blob>;
  provider?: string;
  gender?: 'male' | 'female';
  language?: string;
  /** The speaker's recorded consent, where the voice service needs one. */
  consent_file?: File | Buffer | Blob;
  consent_language?: string;
  consent_confirmed?: boolean;
}
