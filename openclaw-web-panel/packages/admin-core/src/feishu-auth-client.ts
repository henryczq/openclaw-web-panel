import type { FeishuAccountEnv } from '@openclaw-web-panel/admin-contract';

type FetchLike = typeof fetch;

interface FeishuAuthClientOptions {
  env?: FeishuAccountEnv;
  lane?: string;
  debug?: boolean;
  fetchImpl?: FetchLike;
  domain?: 'feishu' | 'lark';
}

interface FeishuAuthInitResponse {
  supported_auth_methods?: string[];
}

interface FeishuAuthBeginResponse {
  verification_uri_complete: string;
  device_code: string;
  interval?: number;
  expire_in?: number;
}

interface FeishuAuthPollResponse {
  client_id?: string;
  client_secret?: string;
  error?: string;
  error_description?: string;
  user_info?: {
    open_id?: string;
    tenant_brand?: string;
  };
}

const FEISHU_ENV_URLS: Record<FeishuAccountEnv, string> = {
  prod: 'https://accounts.feishu.cn',
  boe: 'https://accounts.feishu-boe.cn',
  pre: 'https://accounts.feishu-pre.cn',
};

const LARK_ENV_URLS: Record<FeishuAccountEnv, string> = {
  prod: 'https://accounts.larksuite.com',
  boe: 'https://accounts.larksuite-boe.com',
  pre: 'https://accounts.larksuite-pre.com',
};

function resolveBaseUrl(env: FeishuAccountEnv, domain: 'feishu' | 'lark'): string {
  return domain === 'lark' ? LARK_ENV_URLS[env] : FEISHU_ENV_URLS[env];
}

async function parseJsonResponse<T>(response: Response): Promise<T> {
  const text = await response.text();
  try {
    return JSON.parse(text) as T;
  } catch (error) {
    throw new Error(`Failed to parse Feishu auth response (${response.status}): ${text || String(error)}`);
  }
}

export class FeishuAuthClient {
  private readonly env: FeishuAccountEnv;

  private readonly lane?: string;

  private readonly debug: boolean;

  private readonly fetchImpl: FetchLike;

  private domain: 'feishu' | 'lark';

  constructor(options: FeishuAuthClientOptions = {}) {
    this.env = options.env || 'prod';
    this.lane = options.lane?.trim() || undefined;
    this.debug = options.debug === true;
    this.fetchImpl = options.fetchImpl || fetch;
    this.domain = options.domain || 'feishu';
  }

  setDomain(domain: 'feishu' | 'lark'): void {
    this.domain = domain;
  }

  async init(): Promise<FeishuAuthInitResponse> {
    return this.postForm<FeishuAuthInitResponse>({
      action: 'init',
    });
  }

  async begin(): Promise<FeishuAuthBeginResponse> {
    return this.postForm<FeishuAuthBeginResponse>({
      action: 'begin',
      archetype: 'PersonalAgent',
      auth_method: 'client_secret',
      request_user_info: 'open_id',
    });
  }

  async poll(deviceCode: string): Promise<FeishuAuthPollResponse> {
    return this.postForm<FeishuAuthPollResponse>({
      action: 'poll',
      device_code: deviceCode,
    });
  }

  private async postForm<T>(payload: Record<string, string>): Promise<T> {
    const baseUrl = resolveBaseUrl(this.env, this.domain);
    const headers = new Headers({
      'content-type': 'application/x-www-form-urlencoded',
    });
    if (this.lane) {
      headers.set('x-tt-env', this.lane);
    }

    const url = `${baseUrl}/oauth/v1/app/registration`;
    const body = new URLSearchParams(payload).toString();
    if (this.debug) {
      console.log('[FeishuAuthClient] request', { url, payload, domain: this.domain });
    }

    const response = await this.fetchImpl(url, {
      method: 'POST',
      headers,
      body,
    });

    const parsed = await parseJsonResponse<T>(response);
    if (this.debug) {
      console.log('[FeishuAuthClient] response', { url, status: response.status, parsed });
    }

    return parsed;
  }
}
