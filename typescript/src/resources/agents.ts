import { AxiosRequestConfig } from 'axios';
import {
  Agent,
  CreateAgentParams,
  UpdateAgentParams,
  ListAgentsParams,
} from '../types';

export class Agents {
  constructor(private request: <T = any>(config: AxiosRequestConfig) => Promise<T>) {}

  /**
   * Create a new AI agent
   * 
   * @example
   * const agent = await pollax.agents.create({
   *   name: 'Customer Support Agent',
   *   system_prompt: 'You are a helpful customer support agent.',
   *   provider: 'pollax',
   *   language: 'en-IN',
   *   welcome_message: 'Hello, how can I help you today?',
   * });
   */
  async create(params: CreateAgentParams): Promise<Agent> {
    return this.request<Agent>({
      method: 'POST',
      url: '/api/v1/agents',
      data: params,
    });
  }

  /**
   * List all agents. `system_prompt` is left out; `retrieve` returns it.
   *
   * @example
   * const agents = await pollax.agents.list({ is_active: true });
   */
  async list(params?: ListAgentsParams): Promise<Agent[]> {
    return this.request<Agent[]>({
      method: 'GET',
      url: '/api/v1/agents',
      params,
    });
  }

  /**
   * Get a single agent by ID
   * 
   * @example
   * const agent = await pollax.agents.retrieve('agent_123');
   */
  async retrieve(agentId: string): Promise<Agent> {
    return this.request<Agent>({
      method: 'GET',
      url: `/api/v1/agents/${agentId}`,
    });
  }

  /**
   * Update an agent
   * 
   * @example
   * const agent = await pollax.agents.update('agent_123', {
   *   name: 'Updated Agent Name',
   *   is_active: false,
   * });
   */
  async update(agentId: string, params: UpdateAgentParams): Promise<Agent> {
    return this.request<Agent>({
      method: 'PUT',
      url: `/api/v1/agents/${agentId}`,
      data: params,
    });
  }

  /**
   * Delete an agent
   * 
   * @example
   * await pollax.agents.delete('agent_123');
   */
  async delete(agentId: string): Promise<{ success: boolean }> {
    return this.request({
      method: 'DELETE',
      url: `/api/v1/agents/${agentId}`,
    });
  }

  /**
   * Bind knowledge document IDs to an agent.
   *
   * @example
   * await pollax.agents.setKnowledgeBaseIds('agent_123', ['doc_1', 'doc_2']);
   */
  async setKnowledgeBaseIds(agentId: string, knowledgeBaseIds: string[]): Promise<Agent> {
    return this.update(agentId, { knowledge_base_ids: knowledgeBaseIds });
  }

  /** Copy an agent, with its prompt, voice and settings. */
  async duplicate(agentId: string): Promise<Agent> {
    return this.request<Agent>({
      method: 'POST',
      url: `/api/v1/agents/${agentId}/duplicate`,
    });
  }

  /** Let the agent book and place call-backs by itself, or stop it. */
  async setAutoCallback(
    agentId: string,
    params: { enabled: boolean } & Record<string, any>,
  ): Promise<{ auto_callback: Record<string, any> }> {
    return this.request({
      method: 'PUT',
      url: `/api/v1/agents/${agentId}/auto-callback`,
      data: params,
    });
  }
}
