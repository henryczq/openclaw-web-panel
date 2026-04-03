import { Alert, App, Button, Descriptions, Modal, QRCode, Space, Steps, Tag, Typography } from 'antd';
import type {
  WecomOnboardApplyResult,
  WecomOnboardSession,
  WecomOnboardSessionStatus,
} from '@openclaw-web-panel/admin-contract';
import { useEffect, useRef, useState } from 'react';
import { useAdminClient } from '../../app/AdminClientContext.js';
import { AdminApiError } from '@openclaw-web-panel/admin-client';

const STATUS_COLOR: Record<WecomOnboardSessionStatus, string> = {
  pending: 'processing',
  completed: 'success',
  applied: 'success',
  expired: 'default',
  cancelled: 'default',
  error: 'error',
};

type StepStatus = 'wait' | 'process' | 'finish' | 'error';

function isTerminalStatus(status: WecomOnboardSessionStatus): boolean {
  return ['completed', 'applied', 'expired', 'cancelled', 'error'].includes(status);
}

function shouldCancelSession(status: WecomOnboardSessionStatus): boolean {
  return status === 'pending' || status === 'completed';
}

function formatTimeLabel(value: string | undefined): string {
  if (!value) {
    return '-';
  }

  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? value : parsed.toLocaleString();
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

function buildProgressSteps(input: {
  session: WecomOnboardSession | null;
  applying: boolean;
  appliedResult: WecomOnboardApplyResult | null;
  shouldRestartGateway: boolean;
  bootstrapPlugin: boolean;
}): {
  current: number;
  items: Array<{
    title: string;
    status: StepStatus;
    description: string;
  }>;
} {
  const { session, applying, appliedResult, shouldRestartGateway, bootstrapPlugin } = input;
  const scanDone = session?.status === 'completed' || session?.status === 'applied';
  const applyDone = session?.status === 'applied' || Boolean(appliedResult);
  const restartDone = Boolean(appliedResult?.gatewayRestarted);
  const current = !scanDone ? 0 : !applyDone ? 1 : shouldRestartGateway && !restartDone ? 2 : 3;
  const scanStatus: StepStatus = session?.status === 'error' || session?.status === 'expired'
    ? 'error'
    : scanDone
      ? 'finish'
      : 'process';
  const applyStatus: StepStatus = applyDone ? 'finish' : applying ? 'process' : 'wait';
  const restartStatus: StepStatus = restartDone ? 'finish' : shouldRestartGateway && applyDone ? 'process' : 'wait';
  const doneStatus: StepStatus = applyDone && (!shouldRestartGateway || restartDone) ? 'finish' : 'wait';

  return {
    current,
    items: [
      {
        title: '扫码授权',
        status: scanStatus,
        description: scanDone ? '已拿到 Bot ID / Secret' : '等待企业微信扫码确认',
      },
      {
        title: '写入配置',
        status: applyStatus,
        description: applyDone
          ? (bootstrapPlugin ? '已完成插件准备并写入 openclaw.json' : '已写入 channels.wecom')
          : (bootstrapPlugin
            ? '安装 @wecom/wecom-openclaw-plugin 并写入配置'
            : '仅写入 channels.wecom.botId / secret'),
      },
      {
        title: '重启 Gateway',
        status: restartStatus,
        description: shouldRestartGateway ? (restartDone ? '已重启' : '由你确认是否执行') : '本次不自动重启',
      },
      {
        title: '完成',
        status: doneStatus,
        description: applyDone ? '企业微信机器人已接入' : '等待前面步骤完成',
      },
    ],
  };
}

export function WecomBotOnboardModal({
  open,
  bootstrapPlugin = false,
  onClose,
  onApplied,
}: {
  open: boolean;
  bootstrapPlugin?: boolean;
  onClose: () => void;
  onApplied?: (result: WecomOnboardApplyResult) => void | Promise<void>;
}) {
  const client = useAdminClient();
  const { message, modal } = App.useApp();
  const [session, setSession] = useState<WecomOnboardSession | null>(null);
  const [loading, setLoading] = useState(false);
  const [applying, setApplying] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [appliedResult, setAppliedResult] = useState<WecomOnboardApplyResult | null>(null);
  const pollTimerRef = useRef<number | null>(null);
  const progress = buildProgressSteps({
    session,
    applying,
    appliedResult,
    shouldRestartGateway: false,
    bootstrapPlugin,
  });
  const scanResult = session?.result;
  const hasScanCredentials = Boolean(scanResult?.botId?.trim() && scanResult?.secret?.trim());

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
      return;
    }

    let cancelled = false;
    const start = async () => {
      setLoading(true);
      setError(null);
      setAppliedResult(null);
      try {
        const nextSession = await client.startWecomOnboardSession();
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
  }, [client, open]);

  useEffect(() => {
    if (!open || !session || isTerminalStatus(session.status) || applying) {
      return;
    }

    const delay = Math.max(new Date(session.nextPollAt).getTime() - Date.now(), 1000);
    pollTimerRef.current = window.setTimeout(async () => {
      try {
        const snapshot = await client.getWecomOnboardSession(session.sessionId, true);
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
      setError('还没有获取到 Bot ID / Secret，暂时不能写入配置。');
      return;
    }

    try {
      setApplying(true);
      setError(null);
      const result = await client.applyWecomOnboardSession(session.sessionId, {
        installPlugin: bootstrapPlugin,
        restartGateway: false,
      });
      setSession(result.session);
      setAppliedResult(result);
      await onApplied?.(result);
      message.success('企业微信机器人配置已写入');
      modal.confirm({
        title: '配置已完成，是否现在重启 Gateway？',
        content: '重启后新的企业微信机器人配置会尽快生效。如果暂时不想重启，也可以稍后手动执行。',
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
        await client.cancelWecomOnboardSession(session.sessionId);
      } catch {
        // Ignore cancellation errors while closing the modal.
      }
    }
    onClose();
  };

  return (
    <Modal
      open={open}
      title={bootstrapPlugin ? '一键扫码配置企业微信机器人' : '二维码配置企业微信机器人'}
      width={720}
      onCancel={() => void handleCancel()}
      destroyOnClose
      footer={(
        <Space>
          <Button onClick={() => void handleCancel()}>关闭</Button>
          <Button
            type="primary"
            disabled={session?.status !== 'completed' || !hasScanCredentials}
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
            ? '这里会复用企业微信渠道安装插件里的扫码逻辑。扫码成功后会安装 @wecom/wecom-openclaw-plugin、补齐插件信任项，并把 Bot ID / Secret 写入 openclaw.json。Gateway 是否重启会在完成后再由你确认。'
            : '这里会复用企业微信渠道安装插件里的扫码逻辑。扫码成功后只会把 Bot ID / Secret 写入 channels.wecom，不会重复安装插件，也不会自动重启 Gateway。'}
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
            description={session.error || '请用企业微信手机客户端扫描二维码并完成授权。'}
          />
        ) : null}

        <div style={{ display: 'flex', justifyContent: 'center', padding: '8px 0 4px' }}>
          {session ? (
            <QRCode value={session.qrUrl} size={240} status={loading ? 'loading' : 'active'} />
          ) : (
            <QRCode value="loading" size={240} status="loading" />
          )}
        </div>

        <Descriptions size="small" bordered column={1}>
          <Descriptions.Item label="Bot ID">
            {scanResult?.botId ? <Typography.Text code copyable>{scanResult.botId}</Typography.Text> : '等待扫码'}
          </Descriptions.Item>
          <Descriptions.Item label="Secret">
            {scanResult?.secret ? <Typography.Text code copyable>{scanResult.secret}</Typography.Text> : '等待扫码'}
          </Descriptions.Item>
        </Descriptions>

        <Alert
          type="info"
          showIcon
          message="写入目标"
          description="本次扫码完成后会更新 channels.wecom 下的 botId 和 secret；如果页面中还没有填写名称等信息，你仍然可以继续在表单里补充。"
        />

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
            {session.result ? (
              <Descriptions.Item label="扫描结果">
                <Space wrap>
                  <Tag color={hasScanCredentials ? 'success' : 'default'}>
                    {hasScanCredentials ? '已获取 Bot ID / Secret' : '等待扫码'}
                  </Tag>
                  <Tag>{session.result.botId}</Tag>
                </Space>
              </Descriptions.Item>
            ) : null}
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
