import fs from 'node:fs/promises';
import type {
  ChannelRecentTargetRecord,
  ChannelRecentTargetsInput,
  ChannelRecentTargetsResult,
} from '@openclaw-web-panel/admin-contract';
import { extractJsonPayload, runCommand } from './command-runner.js';

type SessionsCliStoreRecord = {
  agentId?: unknown;
  path?: unknown;
};

type SessionsCliPayload = {
  stores?: unknown;
  path?: unknown;
};

type SessionStoreEntry = {
  updatedAt?: unknown;
  deliveryContext?: {
    channel?: unknown;
    to?: unknown;
    accountId?: unknown;
  };
  lastChannel?: unknown;
  lastTo?: unknown;
  lastAccountId?: unknown;
};

type SessionStoreRecord = Record<string, SessionStoreEntry>;

type SessionStoreTarget = {
  agentId?: string;
  storePath: string;
};

type ResolvedSessionTarget = {
  channel: string;
  target: string;
  accountId?: string;
  updatedAt?: number;
};

const DEFAULT_LIMIT = 12;
const MAX_LIMIT = 30;

function trimToUndefined(value: unknown): string | undefined {
  if (typeof value !== 'string') {
    return undefined;
  }

  const trimmed = value.trim();
  return trimmed || undefined;
}

function normalizeChannel(value: unknown): string | undefined {
  const trimmed = trimToUndefined(value);
  return trimmed ? trimmed.toLowerCase() : undefined;
}

function normalizeAccountId(value: unknown): string | undefined {
  const trimmed = trimToUndefined(value);
  return trimmed ? trimmed.toLowerCase() : undefined;
}

function normalizeUpdatedAt(value: unknown): number | undefined {
  return typeof value === 'number' && Number.isFinite(value) ? value : undefined;
}

function parseSessionStore(raw: string): SessionStoreRecord {
  const parsed = JSON.parse(raw) as unknown;
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    return {};
  }

  return parsed as SessionStoreRecord;
}

function resolveRecentTarget(entry: SessionStoreEntry): ResolvedSessionTarget | null {
  const channel = normalizeChannel(entry.deliveryContext?.channel ?? entry.lastChannel);
  const target = trimToUndefined(entry.deliveryContext?.to ?? entry.lastTo);
  const accountId = normalizeAccountId(entry.deliveryContext?.accountId ?? entry.lastAccountId);

  if (!channel || !target) {
    return null;
  }

  return {
    channel,
    target,
    accountId,
    updatedAt: normalizeUpdatedAt(entry.updatedAt),
  };
}

function resolveLimit(value: unknown): number {
  const parsed = typeof value === 'number' ? Math.trunc(value) : Number.parseInt(String(value || ''), 10);
  if (!Number.isFinite(parsed) || parsed <= 0) {
    return DEFAULT_LIMIT;
  }

  return Math.min(parsed, MAX_LIMIT);
}

function buildDedupeKey(item: {
  channel: string;
  target: string;
  accountId?: string;
}): string {
  return `${item.channel}::${item.accountId || ''}::${item.target}`;
}

function toSessionStoreTargets(payload: SessionsCliPayload | null): SessionStoreTarget[] {
  const stores = Array.isArray(payload?.stores) ? payload?.stores as SessionsCliStoreRecord[] : [];
  const candidates: Array<{ agentId?: string; storePath?: string }> = stores.map((store) => ({
    agentId: trimToUndefined(store.agentId),
    storePath: trimToUndefined(store.path),
  }));
  const storeTargets = candidates.filter((store): store is SessionStoreTarget => Boolean(store.storePath));

  if (storeTargets.length > 0) {
    return storeTargets;
  }

  const singlePath = trimToUndefined(payload?.path);
  return singlePath ? [{ storePath: singlePath }] : [];
}

async function loadSessionStoreTargets(): Promise<{
  targets: SessionStoreTarget[];
  warning?: string;
}> {
  const result = await runCommand('openclaw', ['sessions', '--all-agents', '--json'], { timeoutMs: 20000 });
  const payload = extractJsonPayload<SessionsCliPayload>(result.stdout || result.stderr);
  const targets = toSessionStoreTargets(payload);

  if (targets.length > 0) {
    return { targets };
  }

  const warning = result.success
    ? '未读取到会话存储位置，当前只能手动填写 target。'
    : (result.error || result.stderr || result.stdout || '读取最近会话失败，当前只能手动填写 target。');

  return {
    targets: [],
    warning,
  };
}

export class MessageTargetManager {
  async listRecentTargets(input: ChannelRecentTargetsInput): Promise<ChannelRecentTargetsResult> {
    const channel = normalizeChannel(input.channel);
    if (!channel) {
      throw new Error('缺少渠道 ID（channel）');
    }

    const accountId = normalizeAccountId(input.accountId);
    const limit = resolveLimit(input.limit);
    const collected = new Map<string, ChannelRecentTargetRecord>();
    const warnings: string[] = [];

    const { targets, warning } = await loadSessionStoreTargets();
    if (warning) {
      warnings.push(warning);
    }

    for (const targetStore of targets) {
      try {
        const raw = await fs.readFile(targetStore.storePath, 'utf-8');
        const store = parseSessionStore(raw);

        for (const [sessionKey, entry] of Object.entries(store)) {
          const resolved = resolveRecentTarget(entry);
          if (!resolved || resolved.channel !== channel) {
            continue;
          }

          if (accountId && resolved.accountId !== accountId) {
            continue;
          }

          const dedupeKey = buildDedupeKey(resolved);
          const existing = collected.get(dedupeKey);
          if (existing && (existing.updatedAt || 0) >= (resolved.updatedAt || 0)) {
            continue;
          }

          collected.set(dedupeKey, {
            channel: resolved.channel,
            target: resolved.target,
            accountId: resolved.accountId,
            updatedAt: resolved.updatedAt,
            agentId: targetStore.agentId,
            sessionKey,
          });
        }
      } catch {
        warnings.push(`读取会话存储失败: ${targetStore.storePath}`);
      }
    }

    const items = [...collected.values()]
      .sort((left, right) => (right.updatedAt || 0) - (left.updatedAt || 0))
      .slice(0, limit);

    if (items.length === 0 && warnings.length === 0) {
      warnings.push(
        accountId
          ? '这个账号还没有给 OpenClaw 产生过可复用的历史会话，请先手动填写 target，或先让该账号给 OpenClaw 发过消息。'
          : '当前渠道还没有可复用的历史会话，请先手动填写 target，或先让这个渠道给 OpenClaw 产生过入站消息。',
      );
    }

    return {
      channel,
      accountId,
      items,
      warning: warnings.length > 0 ? warnings.join('\n') : undefined,
    };
  }
}
