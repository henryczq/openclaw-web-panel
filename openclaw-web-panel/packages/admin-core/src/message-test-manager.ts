import type { ChannelMessageTestInput, ChannelMessageTestResult } from '@openclaw-web-panel/admin-contract';
import { extractJsonPayload, runCommand } from './command-runner.js';

type MessageCliJsonEnvelope = {
  action?: string;
  channel?: string;
  payload?: {
    messageId?: string;
    result?: {
      messageId?: string;
    };
  };
};

function trimToUndefined(value: unknown): string | undefined {
  if (typeof value !== 'string') {
    return undefined;
  }

  const trimmed = value.trim();
  return trimmed || undefined;
}

function extractMessageId(payload: unknown): string | undefined {
  if (!payload || typeof payload !== 'object') {
    return undefined;
  }

  const direct = (payload as { messageId?: unknown }).messageId;
  if (typeof direct === 'string' && direct.trim()) {
    return direct.trim();
  }

  const nestedResult = (payload as { result?: unknown }).result;
  if (!nestedResult || typeof nestedResult !== 'object') {
    return undefined;
  }

  const nested = (nestedResult as { messageId?: unknown }).messageId;
  return typeof nested === 'string' && nested.trim() ? nested.trim() : undefined;
}

function buildFailureMessage(result: {
  error?: string;
  stdout: string;
  stderr: string;
}): string {
  const combined = [result.stderr, result.stdout].filter(Boolean).join('\n').trim();
  return result.error || combined || '测试消息发送失败';
}

export class MessageTestManager {
  async send(input: ChannelMessageTestInput): Promise<ChannelMessageTestResult> {
    const channel = trimToUndefined(input.channel);
    const target = trimToUndefined(input.target);
    const accountId = trimToUndefined(input.accountId);
    const rawMessage = typeof input.message === 'string' ? input.message : '';

    if (!channel) {
      throw new Error('缺少渠道 ID（channel）');
    }

    if (!target) {
      throw new Error('缺少目标标识（target）');
    }

    if (!rawMessage.trim()) {
      throw new Error('缺少消息内容（message）');
    }

    const args = ['message', 'send', '--channel', channel, '--target', target, '--message', rawMessage, '--json'];
    if (accountId) {
      args.push('--account', accountId);
    }

    const result = await runCommand('openclaw', args, { timeoutMs: 120000 });
    if (!result.success) {
      throw new Error(buildFailureMessage(result));
    }

    const payload = extractJsonPayload<MessageCliJsonEnvelope>(result.stdout);
    const messageId = extractMessageId(payload?.payload);

    return {
      success: true,
      message: messageId ? `测试消息发送成功，messageId: ${messageId}` : '测试消息发送成功',
      stdout: result.stdout || undefined,
      stderr: result.stderr || undefined,
    };
  }
}
