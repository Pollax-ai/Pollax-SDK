import { AxiosRequestConfig } from 'axios';
import { VoiceProfile, CreateVoiceProfileParams } from '../types';
import { fileRequest } from '../files';

const asBlob = (file: File | Buffer | Blob): Blob =>
  file instanceof Blob ? file : new Blob([file as any]);

export class VoiceCloning {
  constructor(private request: <T = any>(config: AxiosRequestConfig) => Promise<T>) {}

  /**
   * Clone a voice from one recording. Voices for live AI calls also need a
   * recorded consent: pass `consent_file` and `consent_confirmed: true`.
   *
   * @example
   * const voice = await pollax.voiceCloning.create({
   *   name: 'Principal',
   *   gender: 'female',
   *   audio_files: [recording],
   * });
   */
  async create(params: CreateVoiceProfileParams): Promise<VoiceProfile> {
    const { audio_files: files, consent_file: consent, consent_confirmed: agreed, ...fields } = params;
    if (!files?.length) throw new Error('A voice recording is required');
    const config = fileRequest(
      '/api/v1/voice-cloning/clone',
      files[0],
      'voice.wav',
      { ...fields, consent_confirmed: agreed === undefined ? undefined : String(agreed) },
      'audio_file',
    );
    if (consent) (config.data as FormData).append('consent_file', asBlob(consent), 'consent.wav');
    return this.request<VoiceProfile>({ ...config, timeout: 180000 });
  }

  /** The account's cloned voices. */
  async list(): Promise<VoiceProfile[]> {
    const res = await this.request<VoiceProfile[] | { voices?: VoiceProfile[] }>({
      method: 'GET',
      url: '/api/v1/voice-cloning/list',
    });
    return Array.isArray(res) ? res : (res?.voices ?? []);
  }

  /** Which voice services this account can clone with. */
  async providers(): Promise<any> {
    return this.request({ method: 'GET', url: '/api/v1/voice-cloning/providers' });
  }

  async retrieve(voiceId: string): Promise<VoiceProfile> {
    return this.request<VoiceProfile>({
      method: 'GET',
      url: `/api/v1/voice-cloning/voices/${voiceId}`,
    });
  }

  /** Set the voice's gender, so agents using it refer to themselves correctly. */
  async update(voiceId: string, params: { gender: 'male' | 'female' }): Promise<VoiceProfile> {
    return this.request<VoiceProfile>({
      method: 'PATCH',
      url: `/api/v1/voice-cloning/voices/${voiceId}`,
      data: params,
    });
  }

  async delete(voiceId: string): Promise<{ success: boolean }> {
    return this.request({
      method: 'DELETE',
      url: `/api/v1/voice-cloning/voices/${voiceId}`,
    });
  }
}
