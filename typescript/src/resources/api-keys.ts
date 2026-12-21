import { AxiosRequestConfig } from 'axios';
import { ApiKey, CreateApiKeyParams } from '../types';

export class ApiKeys {
  constructor(private request: <T = any>(config: AxiosRequestConfig) => Promise<T>) {}

  /**
   * Create a new API key. `key` holds it in full, this once only.
   *
   * @example
   * const apiKey = await pollax.apiKeys.create({
   *   name: 'Production Key',
   *   mode: 'test',
   * });
   */
  async create(params: CreateApiKeyParams): Promise<ApiKey & { key: string }> {
    const made = await this.request<any>({
      method: 'POST',
      url: '/api/v1/api-keys',
      data: params,
    });
    return { ...made, key: made.apiKey, key_prefix: made.keyPrefix };
  }

  /**
   * List all API keys
   * 
   * @example
   * const keys = await pollax.apiKeys.list();
   */
  async list(): Promise<ApiKey[]> {
    const res = await this.request<{ apiKeys?: ApiKey[] }>({
      method: 'GET',
      url: '/api/v1/api-keys',
    });
    return res?.apiKeys ?? [];
  }

  /**
   * Revoke an API key
   * 
   * @example
   * await pollax.apiKeys.revoke('key_123');
   */
  async revoke(keyId: string): Promise<{ success: boolean }> {
    return this.request({
      method: 'DELETE',
      url: `/api/v1/api-keys/${keyId}`,
    });
  }
}
