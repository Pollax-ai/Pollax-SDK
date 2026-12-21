import { AxiosRequestConfig } from 'axios';
import { PollaxError } from '../errors';
import {
  KnowledgeDocument,
  UploadDocumentParams,
  CreateKnowledgeParams,
  AddKnowledgeUrlParams,
  UploadKnowledgeFileParams,
} from '../types';

/** The upload address picks its reader by the file's ending, so the name needs one. */
function documentFilename({ name: title, file, type }: UploadDocumentParams): string {
  // The server drops everything before a slash.
  const name = title.replace(/[\\/]/g, '-');
  if (/\.(pdf|docx?|txt|md)$/i.test(name)) return name;
  const ending = (file as File).name?.match(/\.[a-z0-9]+$/i)?.[0] ?? `.${type ?? 'txt'}`;
  return name + ending;
}

export class Knowledge {
  constructor(private request: <T = any>(config: AxiosRequestConfig) => Promise<T>) {}

  /**
   * Create a knowledge document from plain text (JSON body).
   * Prefer this for guided Q&A so `retrieve` returns readable `content`.
   *
   * @example
   * const doc = await pollax.knowledge.create({
   *   name: 'Fees FAQ',
   *   content: 'Annual tuition is ₹45,000.',
   *   type: 'txt',
   * });
   */
  async create(params: CreateKnowledgeParams): Promise<KnowledgeDocument> {
    return this.request<KnowledgeDocument>({
      method: 'POST',
      url: '/api/v1/knowledge',
      data: {
        name: params.name,
        content: params.content,
        type: params.type || 'txt',
        ...(params.agent_id ? { agent_id: params.agent_id } : {}),
      },
    });
  }

  /**
   * Add a document from a file, a web address or text, whichever you give.
   *
   * @example
   * const doc = await pollax.knowledge.upload({
   *   name: 'Product Manual.pdf',
   *   file: pdfFile,
   * });
   */
  async upload(params: UploadDocumentParams): Promise<KnowledgeDocument> {
    const { name, file, url, content, agent_id } = params;
    const owner = agent_id ? { agent_id } : {};
    if (file) {
      const filename = documentFilename(params);
      const blob = file instanceof Blob ? file : new Blob([file as any]);
      // A File sends its own name, so wrap it to send the document's.
      return this.uploadFile(new Blob([blob], { type: blob.type }), { filename, ...owner });
    }
    if (url) return this.addUrl({ url, name, ...owner });
    if (content) return this.create({ name, content, ...owner });
    throw new PollaxError('knowledge.upload needs a file, content or url');
  }

  /**
   * Upload a file via POST /knowledge/upload (binary ingest path).
   *
   * @example
   * const doc = await pollax.knowledge.uploadFile(buffer, {
   *   filename: 'handbook.pdf',
   *   agent_id: 'agent_123',
   * });
   */
  async uploadFile(
    file: File | Buffer | Blob,
    params: UploadKnowledgeFileParams = {},
  ): Promise<KnowledgeDocument> {
    const formData = new FormData();
    const filename = params.filename || 'document.bin';
    // Node FormData / undici accept (blob, filename); browsers take File directly.
    // Node 18 has Blob but no File.
    const isFile = typeof File !== 'undefined' && file instanceof File;
    if (typeof Blob !== 'undefined' && file instanceof Blob && !isFile) {
      formData.append('file', file, filename);
    } else if (typeof Buffer !== 'undefined' && Buffer.isBuffer(file)) {
      formData.append('file', new Blob([file]), filename);
    } else {
      formData.append('file', file as any, filename);
    }
    if (params.name) formData.append('name', params.name);
    if (params.agent_id) formData.append('agent_id', params.agent_id);

    return this.request<KnowledgeDocument>({
      method: 'POST',
      url: '/api/v1/knowledge/upload',
      data: formData,
      headers: {
        'Content-Type': 'multipart/form-data',
      },
      maxBodyLength: Infinity,
      maxContentLength: Infinity,
    } as AxiosRequestConfig);
  }

  /**
   * Ingest knowledge from a public URL.
   *
   * @example
   * await pollax.knowledge.addUrl({ url: 'https://school.edu/fees', name: 'Fees' });
   */
  async addUrl(params: AddKnowledgeUrlParams): Promise<KnowledgeDocument> {
    return this.request<KnowledgeDocument>({
      method: 'POST',
      url: '/api/v1/knowledge/url',
      data: params,
    });
  }

  /**
   * Knowledge base aggregate stats for the account.
   */
  async stats(): Promise<Record<string, any>> {
    return this.request({
      method: 'GET',
      url: '/api/v1/knowledge/stats',
    });
  }

  /**
   * List all knowledge documents
   *
   * @example
   * const documents = await pollax.knowledge.list();
   */
  async list(): Promise<KnowledgeDocument[]> {
    const res = await this.request<KnowledgeDocument[] | { data?: KnowledgeDocument[] }>({
      method: 'GET',
      url: '/api/v1/knowledge',
    });
    return Array.isArray(res) ? res : (res?.data ?? []);
  }

  /**
   * Get a single document by ID (includes readable `content` when available).
   *
   * @example
   * const doc = await pollax.knowledge.retrieve('doc_123');
   */
  async retrieve(documentId: string): Promise<KnowledgeDocument> {
    return this.request<KnowledgeDocument>({
      method: 'GET',
      url: `/api/v1/knowledge/${documentId}`,
    });
  }

  /**
   * Delete a document
   *
   * @example
   * await pollax.knowledge.delete('doc_123');
   */
  async delete(documentId: string): Promise<{ success: boolean }> {
    return this.request({
      method: 'DELETE',
      url: `/api/v1/knowledge/${documentId}`,
    });
  }

  /**
   * Search the knowledge base
   *
   * @example
   * const results = await pollax.knowledge.search({
   *   query: 'How do I reset my password?',
   *   limit: 5,
   * });
   */
  async search(params: { query: string; limit?: number }): Promise<{
    results: Array<{
      document_id: string;
      content: string;
      score: number;
    }>;
  }> {
    return this.request({
      method: 'POST',
      url: '/api/v1/knowledge/search',
      data: params,
    });
  }
}
