import httpNode from 'http';
import httpsNode from 'https';
import { URL } from 'url';
import { IncomingHttpHeaders } from 'node:http';

/**
 * HTTP request options
 */
export interface HttpRequestOptions {
  /** HTTP method: GET, POST, PUT, DELETE, etc. Default: GET */
  method?: string;

  /** Request headers */
  headers?: Record<string, string>;

  /** Request body (for POST/PUT requests) */
  body?: string | Buffer;

  /** Request timeout in milliseconds */
  timeout?: number;
}

/**
 * HTTP response returned by `http.request()`
 */
export interface HttpResponse {
  /** HTTP status code */
  status: number;

  /** Response headers */
  headers: IncomingHttpHeaders;

  /** Response body as text */
  body: string;
}

/**
 * Http API exposed to sandboxed scripts
 */
export interface HttpAPI {
  /**
   * Make an HTTP(S) request
   * @param url URL string
   * @param options Request options
   */
  request(url: string, options?: HttpRequestOptions): Promise<HttpResponse>;

  /**
   * Shortcut for GET requests
   */
  get(url: string, headers?: Record<string, string>): Promise<HttpResponse>;

  /**
   * Shortcut for POST requests
   */
  post(
    url: string,
    body: string | Buffer,
    headers?: Record<string, string>
  ): Promise<HttpResponse>;
}

/**
 * Implementation of the HttpAPI
 */
export const http: HttpAPI = {
  async request(url, options = {}) {
    const { method = 'GET', headers = {}, body, timeout = 10000 } = options;
    const parsed = new URL(url);
    const lib = parsed.protocol === 'https:' ? httpsNode : httpNode;

    return new Promise<HttpResponse>((resolve, reject) => {
      const req = lib.request(
        {
          method,
          hostname: parsed.hostname,
          port: parsed.port || (parsed.protocol === 'https:' ? 443 : 80),
          path: parsed.pathname + parsed.search,
          headers,
          timeout,
        },
        (res) => {
          let data = '';
          res.on('data', (chunk) => (data += chunk));
          res.on('end', () =>
            resolve({
              status: res.statusCode || 0,
              headers: res.headers,
              body: data,
            })
          );
        }
      );

      req.on('error', reject);
      if (body) req.write(body);
      req.end();
    });
  },

  async get(url, headers) {
    return http.request(url, { method: 'GET', headers });
  },

  async post(url, body, headers) {
    return http.request(url, { method: 'POST', body, headers });
  },
};
