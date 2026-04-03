import { Alert, App, Button, Descriptions, Form, Input, Modal, QRCode, Space, Steps, Tag, Typography } from 'antd';
import type {
  FeishuOnboardApplyResult,
  FeishuOnboardSession,
  FeishuOnboardSessionStatus,
} from '@openclaw-web-panel/admin-contract';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useAdminClient } from '../../app/AdminClientContext.js';
import { AdminApiError } from '@openclaw-web-panel/admin-client';

const STATUS_COLOR: Record<FeishuOnboardSessionStatus, string> = {
  pending: 'processing',
  completed: 'success',
  applied: 'success',
  expired: 'default',
  denied: 'error',
  cancelled: 'default',
  error: 'error',
};

type StepStatus = 'wait' | 'process' | 'finish' | 'error';

function isTerminalStatus(status: FeishuOnboardSessionStatus): boolean {
  return ['completed', 'applied', 'expired', 'denied', 'cancelled', 'error'].includes(status);
}

function shouldCancelSession(status: FeishuOnboardSessionStatus): boolean {
  return status === 'pending' || status === 'completed';
}

function formatTimeLabel(value: string | undefined): string {
  if (!value) {
    return '-';
  }

  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? value : parsed.toLocaleString();
}

function normalizeAccountId(value: string): string {
  return value.trim();
}

function buildProgressSteps(input: {
  session: FeishuOnboardSession | null;
  applying: boolean;
  appliedResult: FeishuOnboardApplyResult | null;
  bootstrapPlugin: boolean;
}): {
  current: number;
  items: Array<{
    title: string;
    status: StepStatus;
    description: string;
  }>;
} {
  const { session, applying, appliedResult, bootstrapPlugin } = input;
  const scanDone = session?.status === 'completed' || session?.status === 'applied';
  const applyDone = session?.status === 'applied' || Boolean(appliedResult);
  const current = !scanDone ? 0 : !applyDone ? 1 : 3;
  const scanStatus: StepStatus =
    session?.status === 'error' || session?.status === 'expired' || session?.status === 'denied'
      ? 'error'
      : scanDone
        ? 'finish'
        : 'process';
  const applyStatus: StepStatus = applyDone ? 'finish' : applying ? 'process' : 'wait';
  const doneStatus: StepStatus = applyDone ? 'finish' : 'wait';

  return {
    current,
    items: [
      {
        title: '扫码授权',
        status: scanStatus,
        description: scanDone ? '已拿到 App ID / App Secret' : '等待扫码确认',
      },
      {
        title: '写入配置',
        status: applyStatus,
        description: applyDone
          ? (bootstrapPlugin ? '已完成插件准备并写入 openclaw.json' : '已写入 openclaw.json')
          : (bootstrapPlugin
            ? '安装 @larksuite/openclaw-lark 并写入配置'
            : '写入飞书账号到 openclaw.json'),
      },
      {
        title: '重启 Gateway',
        status: 'wait',
        description: applyDone ? '写入完成后可手动选择是否立即重启' : '本次不自动重启',
      },
      {
        title: '完成',
        status: doneStatus,
        description: applyDone ? '等待前面步骤完成' : '等待前面步骤完成',
      },
    ],
  };
}

function formatGatewayRestartError(error: unknown): string {
  if (error instanceof AdminApiError) {
    const hints = Array.isArray(error.hints) && error.hints.length > 0
      ? `建议检查：${error.hints.join('，')}`
      : '';
    return [error.message || 'Gateway 重启失败', hints].filter(Boolean).join('。');
  }

  const raw = error instanceof Error ? error.message : String(error || 'Gateway 重启失败');
  try {
    const parsed = JSON.parse(raw) as {
      error?: string;
      hints?: string[];
    };
    if (parsed && (parsed.error || parsed.hints?.length)) {
      const hints = Array.isArray(parsed.hints) && parsed.hints.length > 0
        ? `建议检查：${parsed.hints.join('，')}`
        : '';
      return [parsed.error || 'Gateway 重启失败', hints].filter(Boolean).join('。');
    }
  } catch {
    // ignore JSON parse failure
  }
  return raw;
}

function ScanResultField({
  label,
  value,
  waitingText = '等待扫码',
  secret = false,
}: {
  label: string;
  value?: string;
  waitingText?: string;
  secret?: boolean;
}) {
  const displayValue = value?.trim() || waitingText;
  return (
    <div
      style={{
        width: '100%',
        padding: '10px 12px',
        border: '1px solid #e5e7eb',
        borderRadius: 12,
        background: '#fafafa',
      }}
    >
      <Typography.Text type="secondary" style={{ display: 'block', marginBottom: 4 }}>
        {label}
      </Typography.Text>
      {displayValue === waitingText ? (
        <Typography.Text>{waitingText}</Typography.Text>
      ) : (
        <Typography.Paragraph
          style={{ marginBottom: 0 }}
          copyable
          code
        >
          {secret ? displayValue : displayValue}
        </Typography.Paragraph>
      )}
    </div>
  );
}

export function FeishuBotOnboardModal({
  open,
  existingAccountIds,
  hasDefaultAccount,
  bootstrapPlugin = false,
  onClose,
  onApplied,
}: {
  open: boolean;
  existingAccountIds: string[];
  hasDefaultAccount: boolean;
  bootstrapPlugin?: boolean;
  onClose: () => void;
  onApplied?: (result: FeishuOnboardApplyResult) => void | Promise<void>;
}) {
  const client = useAdminClient();
  const { message, modal } = App.useApp();
  const [form] = Form.useForm<{ accountId: string }>();
  const [session, setSession] = useState<FeishuOnboardSession | null>(null);
  const [loading, setLoading] = useState(false);
  const [applying, setApplying] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [appliedResult, setAppliedResult] = useState<FeishuOnboardApplyResult | null>(null);
  const pollTimerRef = useRef<number | null>(null);
  const existingAccountSet = useMemo(
    () => new Set(existingAccountIds.map((item) => item.trim().toLowerCase()).filter(Boolean)),
    [existingAccountIds],
  );
  const targetIsDefault = !hasDefaultAccount;
  const progress = buildProgressSteps({
    session,
    applying,
    appliedResult,
    bootstrapPlugin,
  });
  const scanResult = session?.result;
  const hasScanCredentials = Boolean(scanResult?.appId?.trim() && scanResult?.appSecret?.trim());
  const canApply = session?.status === 'completed' && hasScanCredentials;

  useEffect(() => {
    return () => {
      if (pollTimerRef.current !== null) {
        window.clearTimeout(pollTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (!open) {
      setSession(null);
      setError(null);
      setLoading(false);
      setApplying(false);
      setAppliedResult(null);
      form.resetFields();
      return;
    }

    let cancelled = false;
    const start = async () => {
      setLoading(true);
      setError(null);
      setAppliedResult(null);
      form.setFieldsValue({ accountId: '' });
      try {
        const nextSession = await client.startFeishuOnboardSession();
        if (!cancelled) {
          setSession(nextSession);
        }
      } catch (requestError) {
        if (!cancelled) {
          setError(requestError instanceof Error ? requestError.message : String(requestError));
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    void start();
    return () => {
      cancelled = true;
    };
  }, [client, form, open]);

  useEffect(() => {
    if (!open || !session || isTerminalStatus(session.status) || applying) {
      return;
    }

    const delay = Math.max(new Date(session.nextPollAt).getTime() - Date.now(), 1000);
    pollTimerRef.current = window.setTimeout(async () => {
      try {
        const snapshot = await client.getFeishuOnboardSession(session.sessionId, true);
        setSession(snapshot.session);
      } catch (requestError) {
        setError(requestError instanceof Error ? requestError.message : String(requestError));
      }
    }, delay);

    return () => {
      if (pollTimerRef.current !== null) {
        window.clearTimeout(pollTimerRef.current);
        pollTimerRef.current = null;
      }
    };
  }, [applying, client, open, session]);

  const handleApply = async () => {
    if (!session) {
      return;
    }

    if (!hasScanCredentials) {
      setError('还没有获取到 App ID / App Secret，暂时不能添加账号。');
      return;
    }

    try {
      let accountId = 'default';
      if (!targetIsDefault) {
        const values = await form.validateFields();
        accountId = normalizeAccountId(values.accountId);
        if (existingAccountSet.has(accountId.toLowerCase())) {
          throw new Error(`飞书账号 ${accountId} 已存在，请更换一个账号 ID`);
        }
      }

      setApplying(true);
      setError(null);
      const result = await client.applyFeishuOnboardSession(session.sessionId, {
        installPlugin: bootstrapPlugin,
        restartGateway: false,
        disableBundledFeishu: bootstrapPlugin,
        accountId,
      });
      setSession(result.session);
      setAppliedResult(result);
      await onApplied?.(result);
      message.success(targetIsDefault ? '默认飞书账号已写入配置' : `飞书账号 ${accountId} 已写入配置`);

      modal.confirm({
        title: '配置已完成，是否现在立即重启 Gateway？',
        content: '重启后新的飞书配置会尽快生效。如果暂时不想重启，也可以稍后手动执行。',
        okText: '立即重启',
        cancelText: '暂不重启',
        onOk: async () => {
          try {
            await client.runInstallGatewayAction('restart');
            setAppliedResult((currentResult) => currentResult ? { ...currentResult, gatewayRestarted: true } : currentResult);
            message.success('Gateway 已重启');
            onClose();
          } catch (restartError) {
            setError(formatGatewayRestartError(restartError));
          }
        },
        onCancel: () => {
          onClose();
        },
      });
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : String(requestError));
    } finally {
      setApplying(false);
    }
  };

  const handleCancel = async () => {
    if (session && shouldCancelSession(session.status)) {
      try {
        await client.cancelFeishuOnboardSession(session.sessionId);
      } catch {
        // ignore cancellation errors while closing
      }
    }
    onClose();
  };

  return (
    <Modal
      open={open}
      title="二维码添加飞书账号"
      width={720}
      onCancel={() => void handleCancel()}
      destroyOnClose
      footer={(
        <Space>
          <Button onClick={() => void handleCancel()}>关闭</Button>
          <Button
            type="primary"
            disabled={!canApply}
            loading={applying}
            onClick={() => void handleApply()}
          >
            写入配置
          </Button>
        </Space>
      )}
    >
      <Space direction="vertical" size={16} style={{ width: '100%' }}>
        <Typography.Text type="secondary">
          {bootstrapPlugin
            ? '这里会复用 openclaw-lark-tools 的扫码建号流程。扫码成功后会安装 @larksuite/openclaw-lark、写入 openclaw.json，并在完成后由你决定是否立即重启 Gateway。'
            : '这里会复用 openclaw-lark-tools 的扫码建号流程。扫码成功后只会写入飞书账号配置，不会重复安装插件。'}
        </Typography.Text>

        <Steps size="small" current={progress.current} items={progress.items} />

        {error ? <Alert type="error" showIcon message={error} /> : null}

        {session ? (
          <Alert
            type={session.status === 'applied' ? 'success' : session.status === 'completed' ? 'info' : 'warning'}
            showIcon
            message={(
              <Space>
                <span>当前状态</span>
                <Tag color={STATUS_COLOR[session.status]}>{session.status}</Tag>
              </Space>
            )}
            description={session.error || '请用飞书手机客户端扫描二维码并完成授权。'}
          />
        ) : null}

        <div style={{ display: 'flex', justifyContent: 'center', padding: '8px 0 4px' }}>
          {session ? (
            <QRCode value={session.qrUrl} size={240} status={loading ? 'loading' : 'active'} />
          ) : (
            <QRCode value="loading" size={240} status="loading" />
          )}
        </div>

        <Space direction="vertical" size={12} style={{ width: '100%' }}>
          <ScanResultField label="App ID" value={scanResult?.appId} />
          <ScanResultField label="App Secret" value={scanResult?.appSecret} secret />
        </Space>

        {targetIsDefault ? (
          <Alert
            type="info"
            showIcon
            message="当前还没有默认飞书账号"
            description="本次扫码完成后会直接写入 default 账号。"
          />
        ) : (
          <Form form={form} layout="vertical">
            <Form.Item
              label="账号 ID"
              name="accountId"
              rules={[
                { required: true, message: '请输入账号 ID' },
                {
                  validator: async (_rule, value: string) => {
                    const accountId = normalizeAccountId(value || '');
                    if (!accountId) {
                      throw new Error('请输入账号 ID');
                    }
                    if (accountId === 'default') {
                      throw new Error('已有默认账号时，这里请填写新的账号 ID');
                    }
                    if (existingAccountSet.has(accountId.toLowerCase())) {
                      throw new Error('这个账号 ID 已经存在');
                    }
                  },
                },
              ]}
              extra="和“新增账号 / 编辑账号”里的账号 ID 是同一个字段，例如：obsidian、feishu-main。只有拿到扫码结果后才允许写入。"
            >
              <Input placeholder="请输入新的账号 ID，例如：obsidian" />
            </Form.Item>
          </Form>
        )}

        {session ? (
          <Descriptions size="small" bordered column={1}>
            <Descriptions.Item label="授权链接">
              <Typography.Paragraph style={{ marginBottom: 0 }} copyable>
                {session.verificationUrl}
              </Typography.Paragraph>
            </Descriptions.Item>
            <Descriptions.Item label="会话 ID">{session.sessionId}</Descriptions.Item>
            <Descriptions.Item label="过期时间">{formatTimeLabel(session.expiresAt)}</Descriptions.Item>
            <Descriptions.Item label="下次轮询">{formatTimeLabel(session.nextPollAt)}</Descriptions.Item>
            <Descriptions.Item label="扫码结果">
              <Space wrap>
                <Tag color={hasScanCredentials ? 'success' : 'default'}>
                  {hasScanCredentials ? '已获取 App ID / Secret' : '等待扫码'}
                </Tag>
                {scanResult?.domain ? <Tag>{scanResult.domain}</Tag> : null}
                {scanResult?.userInfo?.openId ? <Tag color="blue">{scanResult.userInfo.openId}</Tag> : null}
              </Space>
            </Descriptions.Item>
            <Descriptions.Item label="写入目标">
              {targetIsDefault ? 'default 默认账号' : '命名多账号'}
            </Descriptions.Item>
            {appliedResult ? (
              <Descriptions.Item label="执行结果">
                <Space direction="vertical" size={4} style={{ width: '100%' }}>
                  {appliedResult.messages.map((item, index) => (
                    <Typography.Text key={`${index}-${item}`} type="secondary">
                      {item}
                    </Typography.Text>
                  ))}
                </Space>
              </Descriptions.Item>
            ) : null}
          </Descriptions>
        ) : null}
      </Space>
    </Modal>
  );
}
