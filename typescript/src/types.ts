/**
 * Agent configuration and types
 */

export interface Agent {
  id: string;
  name: string;
  description?: string;
  system_prompt: string;
  provider: 'openai' | 'anthropic' | 'ollama';
  model: string;
  voice_provider?: 'elevenlabs' | 'openai' | 'google';
  voice_id?: string;
  stt_provider?: 'deepgram' | 'whisper' | 'google';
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
}

export interface CreateAgentParams {
  name: string;
  system_prompt: string;
  description?: string;
  provider?: 'openai' | 'anthropic' | 'ollama';
  model?: string;
  voice_provider?: 'elevenlabs' | 'openai' | 'google';
  voice_id?: string;
  stt_provider?: 'deepgram' | 'whisper' | 'google';
  temperature?: number;
  max_tokens?: number;
  config?: Record<string, any>;
}

export interface UpdateAgentParams {
  name?: string;
  description?: string;
  system_prompt?: string;
  provider?: 'openai' | 'anthropic' | 'ollama';
  model?: string;
  voice_provider?: 'elevenlabs' | 'openai' | 'google';
  voice_id?: string;
  is_active?: boolean;
  config?: Record<string, any>;
  knowledge_base_ids?: string[];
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
export type CallStatus =
  | 'initiated'
  | 'ringing'
  | 'in_progress'
  | 'completed'
  | 'failed'
  | 'busy'
  | 'no_answer'
  | 'voicemail';

export interface Call {
  call_sid: string;
  agent_id: string;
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
}

export interface CreateCallParams {
  agent_id: string;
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
  /** Variables substituted into announcement_message / agent prompts (e.g. {name}). */
  variables?: Record<string, any>;
}

export interface ListCallsParams {
  agent_id?: string;
  status?: CallStatus;
  direction?: 'inbound' | 'outbound';
  /** ISO date (YYYY-MM-DD) lower bound on created_at. */
  date_from?: string;
  /** ISO date (YYYY-MM-DD) upper bound on created_at. */
  date_to?: string;
  /** Free-text match on number / agent name. */
  search?: string;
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

export interface CallLineFilters {
  status?: string;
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
  reply?: BroadcastReply | null;
  reply_text?: string | null;
  [key: string]: any;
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

export interface UploadDocumentParams {
  name: string;
  file?: File | Buffer;
  content?: string;
  url?: string;
  type?: 'pdf' | 'txt' | 'docx' | 'url';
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
  success_rate: string;
  avg_duration: string;
  calls_by_status: Record<string, number>;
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

export interface Integration {
  id: string;
  name: string;
  type: 'twilio' | 'salesforce' | 'hubspot' | 'slack' | 'zapier' | 'webhook';
  config: Record<string, any>;
  is_active: boolean;
  tenant_id: string;
  created_at: string;
  updated_at: string;
}

export interface CreateIntegrationParams {
  name: string;
  type: 'twilio' | 'salesforce' | 'hubspot' | 'slack' | 'zapier' | 'webhook';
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
