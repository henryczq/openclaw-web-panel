import { LinkOutlined, RobotOutlined } from '@ant-design/icons';
import {
  Alert,
  AutoComplete,
  Button,
  Card,
  Descriptions,
  Form,
  Input,
  Modal,
  Radio,
  Space,
  Tag,
  Typography,
} from 'antd';
import { useMemo, useState } from 'react';
import type { ManagedDingtalkAccountRecord } from '@openclaw-web-panel/admin-contract';
import { useDingtalkQuickSetup, type DingtalkQuickCreateOptions } from './useDingtalkQuickSetup.js';

const PHASE_LABELS: Record<string, string> = {
  idle: '待开始',
  'installing-plugin': '正在安装插件',
  'enabling-plugin': '正在启用插件',
  'opening-console': '正在打开钉钉开放平台',
  'waiting-login': '等待登录',
  'creating-account': '正在创建账号',
  'reading-credentials': '正在读取凭证',
  'saving-config': '正在写入配置',
  'restarting-gateway': '正在重启 Gateway',
};

function renderSecret(value?: string) {
  if (!value) return '-';
  if (value.length <= 8) return value;
  return `${value.slice(0, 4)}****${value.slice(-4)}`;
}

export function DingtalkQuickSetupCard(props: {
  pluginInstalled?: boolean;
  pluginEnabled?: boolean;
  pluginPackageName?: string;
  adminUrl?: string;
  onOpenChannelPlugins?: () => void;
  namedAccounts: ManagedDingtalkAccountRecord[];
  applyCreateCredentials: (
    options: DingtalkQuickCreateOptions,
    credentials: { clientId: string; clientSecret: string },
  ) => Promise<void>;
  onChanged?: () => Promise<void> | void;
}) {
  const {
    pluginInstalled,
    pluginEnabled,
    pluginPackageName,
    adminUrl,
    onOpenChannelPlugins,
    namedAccounts,
    applyCreateCredentials,
    onChanged,
  } = props;
  const { phase, logs, running, lastCredentials, runQuickCreate } = useDingtalkQuickSetup({
    pluginInstalled,
    pluginEnabled,
    pluginPackageName,
    namedAccounts,
    applyCreateCredentials,
    onChanged,
  });
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [createForm] = Form.useForm<DingtalkQuickCreateOptions>();
  const target = Form.useWatch('target', createForm) || 'default';
  const accountOptions = useMemo(
    () => namedAccounts.map((account) => ({ value: account.accountId, label: account.accountId })),
    [namedAccounts],
  );
  const hasNamedAccounts = namedAccounts.length > 0;
  const hasPluginGap = pluginInstalled === false || pluginEnabled === false;
  const logText =
    logs.length > 0 ? logs.join('\n') : '点击上方按钮后，这里会显示钉钉快捷创建账号的执行过程。';

  const openCreateModal = () => {
    createForm.setFieldsValue({
      target: 'default',
      accountId: namedAccounts[0]?.accountId || '',
    });
    setCreateModalOpen(true);
  };

  const submitCreateModal = async () => {
    const values = await createForm.validateFields();
    await runQuickCreate({
      target: values.target,
      accountId: values.target === 'named' ? String(values.accountId || '').trim() : undefined,
    });
    setCreateModalOpen(false);
  };

  return (
    <>
      <Card
        title={(
          <Space>
            <RobotOutlined />
            <span>钉钉快捷配置</span>
          </Space>
        )}
        extra={(
          <Space wrap>
            {adminUrl ? (
              <Button href={adminUrl} target="_blank" rel="noreferrer" icon={<LinkOutlined />}>
                打开钉钉开放平台
              </Button>
            ) : null}
            {onOpenChannelPlugins ? <Button onClick={onOpenChannelPlugins}>打开渠道插件管理</Button> : null}
          </Space>
        )}
      >
        <Space direction="vertical" size={16} style={{ width: '100%' }}>
          <Alert
            type="info"
            showIcon
            message="流程说明"
            description="这里会复用钉钉开放平台的创建流程：自动打开应用管理页、等待登录、触发 OpenClaw 应用创建、读取 Client ID / Client Secret，并按你的选择写入默认账号或多账号，最后再由你确认是否立即重启 Gateway。"
          />
          <Alert
            type="warning"
            showIcon
            message="浏览器打开位置"
            description="这个快捷流程会在当前 openclaw-web-panel 服务所在机器上打开本地浏览器，而不是在你当前访问面板的网页里直接弹出登录页。"
          />
          {hasPluginGap ? (
            <Alert
              type="warning"
              showIcon
              message="当前钉钉插件未完全就绪"
              description={
                pluginInstalled === false
                  ? '点击快捷按钮时会先尝试自动安装并启用钉钉插件。'
                  : '点击快捷按钮时会先尝试自动启用钉钉插件。'
              }
            />
          ) : null}

          <Space wrap>
            <Button type="primary" loading={running} onClick={openCreateModal}>
              一键创建账号
            </Button>
            <Tag color={phase === 'idle' ? 'default' : 'processing'}>当前阶段：{PHASE_LABELS[phase] || phase}</Tag>
          </Space>

          {lastCredentials ? (
            <Descriptions size="small" bordered column={1}>
              <Descriptions.Item label="Client ID">
                <Typography.Text code copyable>
                  {lastCredentials.clientId}
                </Typography.Text>
              </Descriptions.Item>
              <Descriptions.Item label="Client Secret">
                <Typography.Text code copyable={Boolean(lastCredentials.clientSecret)}>
                  {renderSecret(lastCredentials.clientSecret)}
                </Typography.Text>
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
        title="确认一键创建账号"
        open={createModalOpen}
        onCancel={() => setCreateModalOpen(false)}
        onOk={() => void submitCreateModal()}
        okText="开始创建"
        cancelText="取消"
        confirmLoading={running}
        destroyOnHidden
      >
        <Form form={createForm} layout="vertical" initialValues={{ target: 'default' }}>
          <Form.Item label="写入目标" name="target" rules={[{ required: true, message: '请选择写入目标。' }]}>
            <Radio.Group
              options={[
                { label: '默认账号', value: 'default' },
                { label: '多账号', value: 'named', disabled: !hasNamedAccounts },
              ]}
            />
          </Form.Item>

          {!hasNamedAccounts ? (
            <Alert
              type="info"
              showIcon
              message="当前还没有配置多账号"
              description="本次只能写入默认账号。若需写入多账号，请先在下方“命名账号”区域新增一个账号。"
            />
          ) : null}

          {target === 'named' ? (
            <Form.Item
              label="多账号 ID"
              name="accountId"
              rules={[
                { required: true, message: '请输入要写入的多账号 ID。' },
                {
                  validator: async (_rule, value) => {
                    if (String(value || '').trim()) return;
                    throw new Error('请输入要写入的多账号 ID。');
                  },
                },
              ]}
            >
              <AutoComplete
                options={accountOptions}
                placeholder="例如 dingtalk-bot-2，可选择已有账号或输入新账号"
                filterOption={(inputValue, option) =>
                  String(option?.value || '').toLowerCase().includes(inputValue.toLowerCase())
                }
              />
            </Form.Item>
          ) : null}
        </Form>
      </Modal>
    </>
  );
}
