import { App, Alert, Button, Card, Form, Input, Select, Space, Typography } from 'antd';
import { useCallback, useMemo, useState } from 'react';
import type {
  ChannelMessageTestResult,
  ChannelRecentTargetRecord,
} from '@openclaw-web-panel/admin-contract';
import { useAdminClient } from '../../app/AdminClientContext.js';
import { renderDescribedSelectOption } from '../shared/describedSelect.js';

type ChannelMessageTestFormValues = {
  channel: string;
  target: string;
  account: string;
  message: string;
};

type RecentTargetOption = {
  value: string;
  label: string;
  description: string;
  item: ChannelRecentTargetRecord;
};

const CHANNEL_OPTIONS: Array<{ value: string; label: string; description: string }> = [
  { value: 'feishu', label: '飞书', description: '默认账号或命名账号都可测试' },
  { value: 'dingtalk-connector', label: '钉钉', description: '支持默认账号和多账号' },
  { value: 'qqbot', label: 'QQ Bot', description: '适合测试默认账号或命名账号' },
  { value: 'openclaw-weixin', label: '个人微信', description: '适合测试默认账号或已登录账号' },
  { value: 'wechat-mp', label: '微信公众号', description: '建议优先选择最近会话 target' },
  { value: 'wecom', label: '企微机器人', description: '适合测试机器人主动发送能力' },
  { value: 'wecom-app', label: '企微应用', description: '支持默认账号和多账号' },
  { value: 'wecom-kf', label: '企微客服', description: '建议优先选择最近会话 target' },
] as const;

function trimToUndefined(value: string | undefined): string | undefined {
  const trimmed = typeof value === 'string' ? value.trim() : '';
  return trimmed || undefined;
}

function formatUpdatedAt(updatedAt?: number): string | undefined {
  if (!updatedAt) {
    return undefined;
  }

  try {
    return new Date(updatedAt).toLocaleString('zh-CN', { hour12: false });
  } catch {
    return undefined;
  }
}

function buildRecentTargetDescription(item: ChannelRecentTargetRecord): string {
  const parts = [
    item.accountId ? `账号: ${item.accountId}` : '账号: 自动识别失败',
    item.agentId ? `代理: ${item.agentId}` : null,
    item.sessionKey ? `会话: ${item.sessionKey}` : null,
    formatUpdatedAt(item.updatedAt) ? `最近消息: ${formatUpdatedAt(item.updatedAt)}` : null,
  ].filter(Boolean);

  return parts.join(' | ');
}

export function ChannelMessageTestPanel() {
  const client = useAdminClient();
  const { message } = App.useApp();
  const [form] = Form.useForm<ChannelMessageTestFormValues>();
  const [submitting, setSubmitting] = useState(false);
  const [loadingTargets, setLoadingTargets] = useState(false);
  const [selectedRecentTarget, setSelectedRecentTarget] = useState<string | undefined>();
  const [recentTargets, setRecentTargets] = useState<ChannelRecentTargetRecord[]>([]);
  const [recentTargetsWarning, setRecentTargetsWarning] = useState<string | null>(null);
  const [lastResult, setLastResult] = useState<ChannelMessageTestResult | null>(null);

  const recentTargetOptions = useMemo<RecentTargetOption[]>(
    () =>
      recentTargets.map((item, index) => ({
        value: String(index),
        label: item.target,
        description: buildRecentTargetDescription(item),
        item,
      })),
    [recentTargets],
  );

  const loadRecentTargets = useCallback(async (input?: { channel?: string; account?: string }) => {
    const channel = trimToUndefined(input?.channel ?? form.getFieldValue('channel'));
    const accountId = trimToUndefined(input?.account ?? form.getFieldValue('account'));

    if (!channel) {
      setRecentTargets([]);
      setRecentTargetsWarning('请先选择渠道，再读取最近会话 target。');
      return;
    }

    setLoadingTargets(true);
    try {
      const result = await client.getRecentChannelTargets({
        channel,
        accountId,
        limit: 12,
      });
      setRecentTargets(result.items);
      setRecentTargetsWarning(result.warning || null);
    } catch (error) {
      setRecentTargets([]);
      setRecentTargetsWarning(error instanceof Error ? error.message : '读取最近会话失败，请手动填写 target。');
    } finally {
      setLoadingTargets(false);
    }
  }, [client, form]);

  const handleRecentTargetChange = (value: string | undefined) => {
    setSelectedRecentTarget(value);
    if (!value) {
      return;
    }

    const option = recentTargetOptions.find((item) => item.value === value);
    if (!option) {
      return;
    }

    form.setFieldsValue({
      target: option.item.target,
      account: option.item.accountId || form.getFieldValue('account') || '',
    });
  };

  return (
    <Card
      title="测试发送"
      extra={(
        <Button
          onClick={() => {
            setLastResult(null);
            void loadRecentTargets();
          }}
          loading={loadingTargets}
        >
          读取最近会话
        </Button>
      )}
    >
      <Space direction="vertical" size={16} style={{ width: '100%' }}>
        <Alert
          type="info"
          showIcon
          message="统一入口做测试发送"
          description="渠道设置页里的测试发送已集中到这里。建议先选渠道，再读取最近会话 target，通常能自动带出 target 和 account。"
        />

        {recentTargetsWarning ? (
          <Alert
            type={recentTargets.length > 0 ? 'warning' : 'info'}
            showIcon
            message={recentTargets.length > 0 ? '最近会话提示' : '最近会话说明'}
            description={recentTargetsWarning}
          />
        ) : null}

        <Form
          form={form}
          layout="vertical"
          initialValues={{
            channel: 'feishu',
            target: '',
            account: '',
            message: 'OpenClaw Web Panel 测试消息',
          }}
        >
          <Form.Item label="快捷渠道">
            <Space wrap>
              {CHANNEL_OPTIONS.map((option) => (
                <Button
                  key={option.value}
                  onClick={() => {
                    form.setFieldValue('channel', option.value);
                    setSelectedRecentTarget(undefined);
                    setRecentTargets([]);
                    setRecentTargetsWarning(null);
                    setLastResult(null);
                    void loadRecentTargets({ channel: option.value });
                  }}
                >
                  {option.label}
                </Button>
              ))}
            </Space>
          </Form.Item>

          <Form.Item
            name="channel"
            label="渠道 ID"
            rules={[{ required: true, message: '请选择渠道' }]}
          >
            <Select
              showSearch
              options={CHANNEL_OPTIONS}
              placeholder="请选择需要测试的渠道"
              onChange={(value) => {
                form.setFieldsValue({ channel: value, target: '', account: '' });
                setSelectedRecentTarget(undefined);
                setRecentTargets([]);
                setRecentTargetsWarning(null);
                setLastResult(null);
                void loadRecentTargets({ channel: value, account: '' });
              }}
            />
          </Form.Item>

          <Form.Item
            label="最近会话目标"
            extra="优先从真实入站消息里选择，通常最稳。选中后会自动回填 target 和 account。"
          >
            <Select
              allowClear
              showSearch
              value={selectedRecentTarget}
              onChange={handleRecentTargetChange}
              optionFilterProp="label"
              optionRender={renderDescribedSelectOption}
              options={recentTargetOptions}
              loading={loadingTargets}
              placeholder={
                loadingTargets
                  ? '正在读取最近会话...'
                  : recentTargetOptions.length > 0
                    ? '选择最近收到过消息的 target'
                    : '暂无历史 target，可手动填写'
              }
              notFoundContent={loadingTargets ? '正在读取最近会话...' : '暂无历史会话'}
            />
          </Form.Item>

          <Form.Item
            name="account"
            label="账号 ID"
            extra="默认账号通常可填 default；多账号场景可填具体 accountId。修改账号后可再次读取最近会话。"
          >
            <Input
              placeholder="例如：default、work、support"
              onBlur={() => {
                setSelectedRecentTarget(undefined);
                void loadRecentTargets();
              }}
            />
          </Form.Item>

          <Form.Item
            name="target"
            label="目标标识 target"
            extra="例如 openId、wxid、conversationId 等；如果下方最近会话能选到，尽量不要手填。"
            rules={[{ required: true, message: '请输入 target' }]}
          >
            <Input placeholder="例如：ou_xxx、wxid_xxx、conversation:xxx" />
          </Form.Item>

          <Form.Item
            name="message"
            label="测试消息内容"
            rules={[{ required: true, message: '请输入测试消息内容' }]}
          >
            <Input.TextArea rows={4} placeholder="请输入要发送的测试消息" />
          </Form.Item>

          <Space wrap>
            <Button
              type="primary"
              loading={submitting}
              onClick={async () => {
                try {
                  const values = await form.validateFields();
                  setSubmitting(true);
                  const result = await client.sendChannelTestMessage({
                    channel: values.channel,
                    target: values.target,
                    accountId: trimToUndefined(values.account),
                    message: values.message,
                  });
                  setLastResult(result);
                  message.success(result.message);
                } catch (error) {
                  message.error(error instanceof Error ? error.message : '测试发送失败');
                } finally {
                  setSubmitting(false);
                }
              }}
            >
              发送测试消息
            </Button>
            <Button
              onClick={() => {
                form.setFieldsValue({
                  target: '',
                  account: '',
                  message: 'OpenClaw Web Panel 测试消息',
                });
                setSelectedRecentTarget(undefined);
                setLastResult(null);
              }}
            >
              清空输入
            </Button>
          </Space>
        </Form>

        {lastResult ? (
          <Space direction="vertical" size={12} style={{ width: '100%' }}>
            <Alert type={lastResult.success ? 'success' : 'error'} showIcon message={lastResult.message} />
            {lastResult.stdout ? (
              <div>
                <Typography.Text strong>命令输出</Typography.Text>
                <Typography.Paragraph
                  style={{
                    whiteSpace: 'pre-wrap',
                    background: '#f8fafc',
                    borderRadius: 8,
                    padding: 12,
                    marginBottom: 0,
                  }}
                >
                  {lastResult.stdout}
                </Typography.Paragraph>
              </div>
            ) : null}
            {lastResult.stderr ? (
              <div>
                <Typography.Text strong>错误输出</Typography.Text>
                <Typography.Paragraph
                  style={{
                    whiteSpace: 'pre-wrap',
                    background: '#fff7ed',
                    borderRadius: 8,
                    padding: 12,
                    marginBottom: 0,
                  }}
                >
                  {lastResult.stderr}
                </Typography.Paragraph>
              </div>
            ) : null}
          </Space>
        ) : null}
      </Space>
    </Card>
  );
}
