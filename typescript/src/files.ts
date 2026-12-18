import { AxiosRequestConfig } from 'axios';

/**
 * A multipart upload of one file. Node's `FormData` only takes a Blob (a Buffer
 * throws), and the Content-Type must be left to the HTTP client, which adds the
 * boundary the server needs.
 */
export function fileRequest(
  url: string,
  file: File | Buffer | Blob,
  filename: string,
  fields: Record<string, string | undefined> = {},
  fieldName = 'file',
): AxiosRequestConfig {
  const form = new FormData();
  const blob = file instanceof Blob ? file : new Blob([file as any]);
  form.append(fieldName, blob, (file as File).name || filename);
  for (const [key, value] of Object.entries(fields)) {
    if (value !== undefined) form.append(key, value);
  }
  return {
    method: 'POST',
    url,
    data: form,
    headers: { 'Content-Type': undefined as any },
    maxBodyLength: Infinity,
    maxContentLength: Infinity,
  };
}
