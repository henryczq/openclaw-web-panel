type WecomFetchResult = {
  scode: string;
  authUrl: string;
};

type WecomPollResponse = {
  status?: string;
  bot_info?: {
    botid?: string;
    secret?: string;
  };
};

function getPlatCode(): number {
  switch (process.platform) {
    case 'darwin':
      return 1;
    case 'win32':
      return 2;
    case 'linux':
      return 3;
    default:
      return 0;
  }
}

const QR_GENERATE_URL = `https://work.weixin.qq.com/ai/qc/generate?source=wecom-cli&plat=${getPlatCode()}`;
const QR_QUERY_URL = 'https://work.weixin.qq.com/ai/qc/query_result';
const QR_CODE_PAGE = 'https://work.weixin.qq.com/ai/qc/gen?source=wecom-cli&scode=';

export class WecomAuthClient {
  async start(): Promise<WecomFetchResult> {
    const response = await fetch(QR_GENERATE_URL);
    const payload = await response.json() as {
      data?: {
        scode?: string;
        auth_url?: string;
      };
    };

    if (!payload?.data?.scode || !payload?.data?.auth_url) {
      throw new Error('获取企业微信二维码失败。');
    }

    return {
      scode: payload.data.scode,
      authUrl: payload.data.auth_url,
    };
  }

  async poll(scode: string): Promise<WecomPollResponse> {
    const response = await fetch(`${QR_QUERY_URL}?scode=${encodeURIComponent(scode)}`);
    return response.json() as Promise<WecomPollResponse>;
  }

  getVerificationUrl(scode: string): string {
    return `${QR_CODE_PAGE}${scode}`;
  }
}
