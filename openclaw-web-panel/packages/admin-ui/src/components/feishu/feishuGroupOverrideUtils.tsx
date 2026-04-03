import type { FeishuGroupConfig, FeishuGroupRecord } from '@openclaw-web-panel/admin-contract';
import { Tag } from 'antd';
import type { ReactNode } from 'react';
import { textToList, trimToUndefined } from '../wecom/wecomFormUtils.js';

export type FeishuBooleanMode = 'inherit' | 'true' | 'false';

export type FeishuGroupRuleFormValues = {
  groupId: string;
  enabledMode: FeishuBooleanMode;
  requireMentionMode: FeishuBooleanMode;
  groupPolicy?: string;
  allowFrom: string;
  systemPrompt: string;
};

export function toBooleanMode(value: unknown): FeishuBooleanMode {
  if (value === true) {
    return 'true';
  }

  if (value === false) {
    return 'false';
  }

  return 'inherit';
}

export function parseBooleanMode(value: unknown): boolean | undefined {
  if (value === 'true') {
    return true;
  }

  if (value === 'false') {
    return false;
  }

  return undefined;
}

export function toFeishuGroupFormValues(record?: FeishuGroupRecord | null, groupId = ''): FeishuGroupRuleFormValues {
  return {
    groupId: record?.groupId || groupId,
    enabledMode: toBooleanMode(record?.enabled),
    requireMentionMode: toBooleanMode(record?.requireMention),
    groupPolicy: typeof record?.groupPolicy === 'string' ? record.groupPolicy : undefined,
    allowFrom: Array.isArray(record?.allowFrom) ? record.allowFrom.join('\n') : '',
    systemPrompt: typeof record?.systemPrompt === 'string' ? record.systemPrompt : '',
  };
}

export function buildFeishuGroupSummaryTags(record: FeishuGroupRecord): ReactNode[] {
  const tags: ReactNode[] = [];

  if (record.enabled === true) {
    tags.push(
      <Tag color="green" key="enabled">
        启用规则
      </Tag>,
    );
  } else if (record.enabled === false) {
    tags.push(
      <Tag color="red" key="disabled">
        禁用规则
      </Tag>,
    );
  } else {
    tags.push(<Tag key="enabled-inherit">启用状态继承</Tag>);
  }

  if (record.requireMention === true) {
    tags.push(
      <Tag color="blue" key="mention-on">
        必须 @
      </Tag>,
    );
  } else if (record.requireMention === false) {
    tags.push(
      <Tag color="gold" key="mention-off">
        无需 @
      </Tag>,
    );
  } else {
    tags.push(<Tag key="mention-inherit">@ 规则继承</Tag>);
  }

  if (record.groupPolicy) {
    tags.push(
      <Tag color="purple" key="group-policy">
        {record.groupPolicy}
      </Tag>,
    );
  }

  if (Array.isArray(record.allowFrom) && record.allowFrom.length > 0) {
    tags.push(<Tag key="allow-count">allowFrom {record.allowFrom.length}</Tag>);
  }

  if (typeof record.systemPrompt === 'string' && record.systemPrompt.trim()) {
    tags.push(<Tag key="system-prompt">含系统提示词</Tag>);
  }

  return tags;
}

export function buildFeishuGroupPayload(values: FeishuGroupRuleFormValues): Partial<FeishuGroupConfig> {
  return {
    enabled: parseBooleanMode(values.enabledMode),
    requireMention: parseBooleanMode(values.requireMentionMode),
    groupPolicy: typeof values.groupPolicy === 'string' ? trimToUndefined(values.groupPolicy) : undefined,
    allowFrom: textToList(values.allowFrom),
    systemPrompt: trimToUndefined(values.systemPrompt),
  };
}
