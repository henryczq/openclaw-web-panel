import { LinkOutlined, RobotOutlined } from '@ant-design/icons';
import {
  Alert,
  AutoComplete,
  Button,
  Card,
  Descriptions,
  Form,
  Input,
  InputNumber,
  Modal,
  Radio,
  Space,
  Tag,
  Typography,
} from 'antd';
import { useMemo, useState } from 'react';
import type { ManagedQqAccountRecord } from '@openclaw-web-panel/admin-contract';
import { useQqQuickSetup, type QqQuickReadOptions } from './useQqQuickSetup.js';

const PHASE_LABELS: Record<string, string> = {
  idle: '待开始',
  'installing-plugin': '正在安装插件',
  'enabling-plugin': '正在启用插件',
  'opening-console': '正在打开 QQ 开放平台',
  'waiting-login': '等待扫码登录',
  'creating-robot': '正在创建机器人',
  'reading-credentials': '正在读取配置',
  'saving-config': '正在保存配置',
  'restarting-gateway': '正在重启 Gateway',
};

function renderSecret(value?: string) {
  if (!value) {
    return '-';
  }

  if (value.length <= 8) {
    return value;
  }

  return `${value.slice(0, 4)}****${value.slice(-4)}`;
}

export function QqQuickSetupCard(props: {
  pluginInstalled?: boolean;
  pluginEnabled?: boolean;
  pluginPackageName?: string;
  adminUrl?: string;
  onOpenChannelPlugins?: () => void;
  defaultAccountConfigured: boolean;
  namedAccounts: ManagedQqAccountRecord[];
  applyReadCredentials: (
    options: QqQuickReadOptions,
    credentials: { appId: string; clientSecret?: string },
  ) => Promise<void>;
  onChanged?: () => Promise<void> | void;
}) {
  const {
    pluginInstalled,
    pluginEnabled,
    pluginPackageName,
    adminUrl,
    onOpenChannelPlugins,
    defaultAccountConfigured,
    namedAccounts,
    applyReadCredentials,
    onChanged,
  } = props;
  const { phase, logs, runningAction, lastCredentials, runQuickAction } = useQqQuickSetup({
    pluginInstalled,
    pluginEnabled,
    pluginPackageName,
    defaultAccountConfigured,
    namedAccounts,
    applyReadCredentials,
    onChanged,
  });
  const [readModalOpen, setReadModalOpen] = useState(false);
  const [readForm] = Form.useForm<QqQuickReadOptions>();
  const readTarget = Form.useWatch('target', readForm) || 'default';
  const hasPluginGap = pluginInstalled === false || pluginEnabled === false;
  const accountOptions = useMemo(
    () =>
      namedAccounts.map((account) => ({
        value: account.accountId,
        label: account.accountId,
      })),
    [namedAccounts],
  );
  const logText = logs.length > 0
    ? logs.join('\n')
    : '点击上方按钮后，这里会显示 QQ 快捷配置的执行过程。';

  const openReadModal = () => {
    readForm.setFieldsValue({
      target: 'default',
      accountId: namedAccounts[0]?.accountId || '',
      robotIndex: 1,
    });
    setReadModalOpen(true);
  };

  const closeReadModal = () => {
    setReadModalOpen(false);
  };

  const submitReadModal = async () => {
    const values = await readForm.validateFields();
    await runQuickAction('read', {
      target: values.target,
      accountId: values.target === 'named' ? String(values.accountId || '').trim() : undefined,
      robotIndex: Number(values.robotIndex || 1),
    });
    closeReadModal();
  };

  return (
    <>
      <Card
        title={(
          <Space>
            <RobotOutlined />
            <span>QQ 快捷配置</span>
          </Space>
        )}
        extra={(
          <Space wrap>
            {adminUrl ? (
              <Button href={adminUrl} target="_blank" rel="noreferrer" icon={<LinkOutlined />}>
                打开 QQ 开放平台
              </Button>
            ) : null}
            {onOpenChannelPlugins ? (
              <Button onClick={onOpenChannelPlugins}>
                打开渠道插件管理
              </Button>
            ) : null}
          </Space>
        )}
      >
        <Space direction="vertical" size={16} style={{ width: '100%' }}>
          <Alert
            type="info"
            showIcon
            message="流程说明"
            description="这里会复用桌面版的 QQ 管理流程：自动打开 QQ 开放平台、等待扫码登录、创建机器人或读取配置。读取配置前会先让你确认写入到默认账号还是多账号，并指定读取第几个机器人，最后再由你确认是否立即重启 Gateway。"
          />

          <Alert
            type="warning"
            showIcon
            message="浏览器打开位置"
            description="这个快捷流程会在当前 openclaw-web-panel 服务所在机器上打开本地 Edge/Chrome 浏览器，而不是在你当前访问面板的这个网页里直接弹出 QQ 登录页。"
          />

          {hasPluginGap ? (
            <Alert
              type="warning"
              showIcon
              message="当前 QQ 插件未完全就绪"
              description={
                pluginInstalled === false
                  ? '点击快捷按钮时会先尝试自动安装并启用 QQ 插件。'
                  : '点击快捷按钮时会先尝试自动启用 QQ 插件。'
              }
            />
          ) : null}

          <Space wrap>
            <Button
              type="primary"
              loading={runningAction === 'create'}
              onClick={() => {
                void runQuickAction('create');
              }}
            >
              一键创建机器人
            </Button>
            <Button
              loading={runningAction === 'read'}
              onClick={openReadModal}
            >
              一键读取配置
            </Button>
            <Tag color={phase === 'idle' ? 'default' : 'processing'}>
              当前阶段：{PHASE_LABELS[phase] || phase}
            </Tag>
          </Space>

          {lastCredentials ? (
            <Descriptions size="small" bordered column={1}>
              <Descriptions.Item label="App ID">
                <Typography.Text code copyable>
                  {lastCredentials.appId}
                </Typography.Text>
              </Descriptions.Item>
              <Descriptions.Item label="Client Secret">
                <Typography.Text code copyable={Boolean(lastCredentials.clientSecret)}>
                  {renderSecret(lastCredentials.clientSecret)}
                </Typography.Text>
              </Descriptions.Item>
              <Descriptions.Item label="读取结果">
                {lastCredentials.needManualInput
                  ? '已回填 App ID，需要你手动补全 Client Secret。'
                  : '已读取完整配置，可直接自动保存。'}
              </Descriptions.Item>
            </Descriptions>
          ) : null}

          <div>
            <Typography.Text strong style={{ display: 'block', marginBottom: 8 }}>
              执行日志
            </Typography.Text>
            <Input.TextArea readOnly value={logText} autoSize={{ minRows: 8, maxRows: 16 }} />
          </div>
        </Space>
      </Card>

      <Modal
        title="确认一键读取配置"
        open={readModalOpen}
        onCancel={closeReadModal}
        onOk={() => {
          void submitReadModal();
        }}
        okText="开始读取"
        cancelText="取消"
        confirmLoading={runningAction === 'read'}
        destroyOnHidden
      >
        <Form form={readForm} layout="vertical" initialValues={{ target: 'default', robotIndex: 1 }}>
          <Form.Item
            label="写入目标"
            name="target"
            rules={[{ required: true, message: '请选择写入目标。' }]}
          >
            <Radio.Group
              options={[
                { label: '默认账号', value: 'default' },
                {
                  label: '多账号',
                  value: 'named',
                  disabled: !defaultAccountConfigured,
                },
              ]}
            />
          </Form.Item>

          {!defaultAccountConfigured ? (
            <Alert
              type="info"
              showIcon
              message="当前还没有配置默认账号"
              description="按当前规则，未先配置默认账号时，这里只能把读取结果写入默认账号，多账号选项暂时不可用。"
            />
          ) : null}

          {readTarget === 'named' ? (
            <Form.Item
              label="多账号 ID"
              name="accountId"
              rules={[
                { required: true, message: '请输入要写入的多账号 ID。' },
                {
                  validator: async (_, value) => {
                    if (String(value || '').trim()) {
                      return;
                    }
                    throw new Error('请输入要写入的多账号 ID。');
                  },
                },
              ]}
            >
              <AutoComplete
                options={accountOptions}
                placeholder="例如 qq-bot-2，可选择已有账号或输入新账号"
                filterOption={(inputValue, option) =>
                  String(option?.value || '').toLowerCase().includes(inputValue.toLowerCase())
                }
              />
            </Form.Item>
          ) : null}

          <Form.Item
            label="读取第几个机器人"
            name="robotIndex"
            extra="默认读取第 1 个机器人。如果填 2，就会读取列表中的第 2 个机器人卡片，并在该卡片上点击查看和复制密钥。"
            rules={[
              { required: true, message: '请输入机器人序号。' },
              {
                validator: async (_, value) => {
                  if (Number.isInteger(value) && Number(value) >= 1) {
                    return;
                  }
                  throw new Error('机器人序号必须是大于等于 1 的整数。');
                },
              },
            ]}
          >
            <InputNumber min={1} precision={0} style={{ width: '100%' }} />
          </Form.Item>
        </Form>
      </Modal>
    </>
  );
}
