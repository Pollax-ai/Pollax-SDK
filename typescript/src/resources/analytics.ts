import { AxiosRequestConfig } from 'axios';
import { DashboardStats, CallVolumeData } from '../types';

export class Analytics {
  constructor(private request: <T = any>(config: AxiosRequestConfig) => Promise<T>) {}

  /**
   * Get dashboard statistics
   * 
   * @example
   * const stats = await pollax.analytics.getStats();
   */
  async getStats(): Promise<DashboardStats> {
    return this.request<DashboardStats>({
      method: 'GET',
      url: '/api/v1/analytics/stats',
    });
  }

  /**
   * Get call volume over time
   * 
   * @example
   * const volume = await pollax.analytics.getCallVolume({ period: '7d' });
   */
  async getCallVolume(params?: { period?: '24h' | '7d' | '30d' }): Promise<CallVolumeData> {
    return this.request<CallVolumeData>({
      method: 'GET',
      url: '/api/v1/analytics/call-volume',
      params,
    });
  }

  /**
   * How each caller number is being answered, with its spam signal.
   *
   * @example
   * await pollax.analytics.getNumberHealth({ period: '7d' });
   */
  async getNumberHealth(params?: AnalyticsWindow): Promise<any> {
    return this.request({ method: 'GET', url: '/api/v1/analytics/number-health', params });
  }

  /** Why calls did not connect, for the account or one campaign. */
  async getDeliveryDiagnostics(
    params?: AnalyticsWindow & { campaign_id?: string; mode?: string },
  ): Promise<any> {
    return this.request({ method: 'GET', url: '/api/v1/analytics/delivery-diagnostics', params });
  }

  /** Spend over time. */
  async getSpend(params?: AnalyticsWindow): Promise<any> {
    return this.request({ method: 'GET', url: '/api/v1/analytics/spend', params });
  }

  /** The busiest agents. */
  async getTopAgents(params?: AnalyticsWindow & { limit?: number }): Promise<any> {
    return this.request({ method: 'GET', url: '/api/v1/analytics/top-agents', params });
  }

  /** Calls in progress now, against the account's limit. */
  async getConcurrentUsage(): Promise<any> {
    return this.request({ method: 'GET', url: '/api/v1/analytics/concurrent-usage' });
  }
}

/** A period (`7d`) or a from/to range. */
export interface AnalyticsWindow {
  period?: '24h' | '7d' | '30d';
  from?: string;
  to?: string;
}
