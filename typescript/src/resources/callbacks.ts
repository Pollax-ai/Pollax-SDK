import { AxiosRequestConfig } from 'axios';
import { Callback, CallbacksPage } from '../types';

/** Call-backs the agents promised, and the ones you plan yourself. */
export class Callbacks {
  constructor(private request: <T = any>(config: AxiosRequestConfig) => Promise<T>) {}

  /**
   * @example
   * const { data, counts } = await pollax.callbacks.list({ limit: 50 });
   */
  async list(params?: Record<string, any>): Promise<CallbacksPage> {
    return this.request<CallbacksPage>({ method: 'GET', url: '/api/v1/callbacks', params });
  }

  /** Move, cancel, assign or rename a call-back. */
  async update(
    callbackId: string,
    params: {
      status?: 'cancelled';
      due_at?: string;
      owner_user_id?: string | null;
      reason?: string;
      contact_name?: string;
    },
  ): Promise<Callback> {
    const res = await this.request<{ data: Callback }>({
      method: 'PATCH',
      url: `/api/v1/callbacks/${callbackId}`,
      data: params,
    });
    return res.data;
  }

  /** Place the call-back now, even outside calling hours. */
  async callNow(callbackId: string): Promise<any> {
    return this.request({ method: 'POST', url: `/api/v1/callbacks/${callbackId}/call-now` });
  }
}
