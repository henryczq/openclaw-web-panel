import {
  CloudDownloadOutlined,
  CloudUploadOutlined,
  DeleteOutlined,
  EditOutlined,
  PlayCircleOutlined,
  PlusOutlined,
  PoweroffOutlined,
} from '@ant-design/icons';
import {
  Alert,
  App,
  Button,
  Card,
  Drawer,
  Form,
  Input,
  Popconfirm,
  Select,
  Space,
  Switch,
  Table,
  Tag,
  Typography,
  type TableColumnsType,
} from 'antd';
import type { ConfigEnvironment } from '@openclaw-web-panel/admin-contract';
import { useMemo, useState } from 'react';
import { useAdminClient } from '../app/AdminClientContext.js';
import { useAsyncData } from '../hooks/useAsyncData.js';
import { useIsMobile } from '../hooks/useIsMobile.js';

const TEXT = {
  title: '\u591a\u73af\u5883\u914d\u7f6e',
  desc: '\u7ba1\u7406\u672c\u5730\u4e0e\u8fdc\u7a0b\u914d\u7f6e\u6e90\uff0c\u5e76\u968f\u65f6\u5207\u6362\u5f53\u524d\u6b63\u5728\u7f16\u8f91\u7684\u73af\u5883\u3002',
  guideTitle: '\u63a8\u8350\u6d41\u7a0b',
  guideDesc: '\u8fdc\u7a0b\u73af\u5883\u5efa\u8bae\u5148\u62c9\u53d6\u5230\u672c\u5730\u526f\u672c\uff0c\u5207\u6362\u5230\u8be5\u73af\u5883\u540e\u5b8c\u6210\u7f16\u8f91\uff0c\u786e\u8ba4\u65e0\u8bef\u518d\u63a8\u9001\u56de\u8fdc\u7a0b\uff0c\u5e76\u6309\u9700\u91cd\u542f\u7f51\u5173\u3002',
  envList: '\u73af\u5883\u5217\u8868',
  createEnv: '\u65b0\u589e\u73af\u5883',
  editEnv: '\u7f16\u8f91\u73af\u5883',
  save: '\u4fdd\u5b58',
  env: '\u73af\u5883',
  localConfig: '\u672c\u5730\u914d\u7f6e',
  remoteConfig: '\u8fdc\u7a0b\u914d\u7f6e',
  actions: '\u64cd\u4f5c',
  current: '\u5f53\u524d',
  localOnly: '\u672c\u5730\u914d\u7f6e',
  remotePrefix: '\u8fdc\u7a0b',
  activate: '\u542f\u7528',
  edit: '\u7f16\u8f91',
  pull: '\u62c9\u53d6',
  push: '\u63a8\u9001',
  restartGateway: '\u91cd\u542f\u7f51\u5173',
  remove: '\u5220\u9664',
  envId: '\u73af\u5883 ID',
  envName: '\u73af\u5883\u540d\u79f0',
  envKind: '\u73af\u5883\u7c7b\u578b',
  localPath: '\u672c\u5730\u914d\u7f6e\u8def\u5f84',
  sshTarget: 'SSH \u76ee\u6807',
  remotePath: '\u8fdc\u7a0b\u914d\u7f6e\u8def\u5f84',
  backupBeforePush: '\u63a8\u9001\u524d\u5148\u5907\u4efd\u8fdc\u7a0b\u6587\u4ef6',
  description: '\u8bf4\u660e',
  localKind: '\u672c\u5730\u914d\u7f6e',
  remoteKind: '\u8fdc\u7a0b\u526f\u672c\u73af\u5883',
  loadingSwitch: '\u6b63\u5728\u5207\u6362\u73af\u5883...',
  loadingPull: '\u6b63\u5728\u62c9\u53d6\u8fdc\u7a0b\u914d\u7f6e...',
  loadingPush: '\u6b63\u5728\u63a8\u9001\u672c\u5730\u914d\u7f6e\u5230\u8fdc\u7a0b...',
  loadingRestart: '\u6b63\u5728\u91cd\u542f\u8fdc\u7a0b\u7f51\u5173...',
  loadingDelete: '\u6b63\u5728\u5220\u9664\u73af\u5883...',
  switched: '\u73af\u5883\u5df2\u5207\u6362',
  pulled: '\u8fdc\u7a0b\u914d\u7f6e\u5df2\u62c9\u53d6\u5230\u672c\u5730',
  pushed: '\u672c\u5730\u914d\u7f6e\u5df2\u63a8\u9001\u5230\u8fdc\u7a0b',
  restarted: '\u8fdc\u7a0b\u7f51\u5173\u5df2\u91cd\u542f',
  deleted: '\u73af\u5883\u5df2\u5220\u9664',
  saved: '\u73af\u5883\u5df2\u4fdd\u5b58',
  failed: '\u64cd\u4f5c\u5931\u8d25',
  idRequired: '\u8bf7\u8f93\u5165\u73af\u5883 ID',
  nameRequired: '\u8bf7\u8f93\u5165\u73af\u5883\u540d\u79f0',
  kindRequired: '\u8bf7\u9009\u62e9\u73af\u5883\u7c7b\u578b',
  localPathRequired: '\u8bf7\u8f93\u5165\u672c\u5730\u914d\u7f6e\u8def\u5f84',
  sshRequired: '\u8bf7\u8f93\u5165 SSH \u76ee\u6807',
  remotePathRequired: '\u8bf7\u8f93\u5165\u8fdc\u7a0b\u914d\u7f6e\u8def\u5f84',
  exampleEnvId: 'prod-ubuntu',
  exampleEnvName: 'Ubuntu Production',
  exampleLocalPath: 'E:\\\\openclaw\\\\openclaw.json',
  exampleSsh: 'root@111.228.26.61',
  exampleRemotePath: '/root/.openclaw/openclaw.json',
  exampleDesc: '\u73af\u5883\u7528\u9014\u8bf4\u660e',
} as const;

export function EnvironmentsPage({
  onEnvironmentChanged,
}: {
  onEnvironmentChanged?: () => void;
}) {
  const client = useAdminClient();
  const isMobile = useIsMobile();
  const { message } = App.useApp();
  const query = useAsyncData(() => client.getEnvironments());
  const [form] = Form.useForm<ConfigEnvironment>();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editing, setEditing] = useState<ConfigEnvironment | null>(null);

  const environments = query.data?.environments || [];
  const activeEnvironmentId = query.data?.activeEnvironmentId || '';

  const openCreate = () => {
    setEditing(null);
    form.resetFields();
    form.setFieldsValue({
      kind: 'local',
      backupBeforePush: true,
    } as Partial<ConfigEnvironment>);
    setDrawerOpen(true);
  };

  const openEdit = (environment: ConfigEnvironment) => {
    setEditing(environment);
    form.setFieldsValue(environment);
    setDrawerOpen(true);
  };

  const reloadAll = async () => {
    await query.reload();
    onEnvironmentChanged?.();
  };

  const runEnvironmentAction = async (
    loadingText: string,
    action: () => Promise<unknown>,
    successText: string,
  ) => {
    const hide = message.loading(loadingText, 0);
    try {
      await action();
      await reloadAll();
      message.success(successText);
    } catch (error) {
      message.error(error instanceof Error ? error.message : TEXT.failed);
    } finally {
      hide();
    }
  };

  const columns = useMemo<TableColumnsType<ConfigEnvironment>>(() => [
    {
      title: TEXT.env,
      key: 'name',
      render: (_value: unknown, record: ConfigEnvironment) => {
        const isActive = record.id === activeEnvironmentId;
        return (
          <Space direction="vertical" size={2}>
            <Space>
              <Typography.Text
                strong
                style={{
                  color: isActive ? '#52c41a' : undefined,
                  fontWeight: isActive ? 700 : 600,
                  fontSize: isActive ? 16 : undefined,
                }}
              >
                {record.name}
              </Typography.Text>
              <Tag>{record.id}</Tag>
              {isActive ? <Tag color="green">{TEXT.current}</Tag> : null}
            </Space>
            <Typography.Text type="secondary">
              {record.kind === 'remote_copy' ? `${TEXT.remotePrefix}: ${record.sshTarget}` : TEXT.localOnly}
            </Typography.Text>
          </Space>
        );
      },
    },
    {
      title: TEXT.localConfig,
      dataIndex: 'localConfigPath',
      key: 'localConfigPath',
    },
    {
      title: TEXT.remoteConfig,
      key: 'remoteConfigPath',
      render: (_value: unknown, record: ConfigEnvironment) => record.remoteConfigPath || '-',
    },
    {
      title: TEXT.actions,
      key: 'actions',
      render: (_value: unknown, record: ConfigEnvironment) => (
        <Space wrap>
          <Button
            icon={<PlayCircleOutlined />}
            disabled={record.id === activeEnvironmentId}
            onClick={() => {
              void runEnvironmentAction(TEXT.loadingSwitch, () => client.activateEnvironment(record.id), TEXT.switched);
            }}
          >
            {TEXT.activate}
          </Button>
          <Button icon={<EditOutlined />} onClick={() => openEdit(record)}>
            {TEXT.edit}
          </Button>
          {record.kind === 'remote_copy' ? (
            <>
              <Button
                icon={<CloudDownloadOutlined />}
                onClick={() => {
                  void runEnvironmentAction(TEXT.loadingPull, () => client.pullEnvironment(record.id), TEXT.pulled);
                }}
              >
                {TEXT.pull}
              </Button>
              <Button
                icon={<CloudUploadOutlined />}
                onClick={() => {
                  void runEnvironmentAction(TEXT.loadingPush, () => client.pushEnvironment(record.id), TEXT.pushed);
                }}
              >
                {TEXT.push}
              </Button>
              <Popconfirm
                title="确认重启远程 Gateway？"
                description="这会在目标服务器上执行网关重启。建议先确认本地配置已推送完成。"
                onConfirm={() => {
                  void runEnvironmentAction(
                    TEXT.loadingRestart,
                    () => client.restartEnvironmentGateway(record.id),
                    TEXT.restarted,
                  );
                }}
              >
                <Button icon={<PoweroffOutlined />}>
                  {TEXT.restartGateway}
                </Button>
              </Popconfirm>
            </>
          ) : null}
          <Button
            danger
            icon={<DeleteOutlined />}
            onClick={() => {
              void runEnvironmentAction(TEXT.loadingDelete, () => client.deleteEnvironment(record.id), TEXT.deleted);
            }}
          >
            {TEXT.remove}
          </Button>
        </Space>
      ),
    },
  ], [activeEnvironmentId, client, onEnvironmentChanged, query]);

  return (
    <Space direction="vertical" size={16} style={{ width: '100%' }}>
      <div>
        <Typography.Title level={2} style={{ marginBottom: 4 }}>
          {TEXT.title}
        </Typography.Title>
        <Typography.Text type="secondary">{TEXT.desc}</Typography.Text>
      </div>

      <Alert type="info" showIcon message={TEXT.guideTitle} description={TEXT.guideDesc} />

      {query.error ? <Alert type="error" showIcon message={query.error} /> : null}

      <Card
        title={TEXT.envList}
        extra={(
          <Button size={isMobile ? 'small' : 'middle'} type="primary" icon={<PlusOutlined />} onClick={openCreate}>
            {TEXT.createEnv}
          </Button>
        )}
      >
        {isMobile ? (
          <Space direction="vertical" size={12} style={{ width: '100%' }}>
            {environments.map((environment) => {
              const isActive = environment.id === activeEnvironmentId;
              return (
                <Card
                  key={environment.id}
                  size="small"
                  title={(
                    <Space wrap size={6}>
                      <Typography.Text strong>{environment.name}</Typography.Text>
                      <Tag>{environment.id}</Tag>
                      {isActive ? <Tag color="green">{TEXT.current}</Tag> : null}
                    </Space>
                  )}
                >
                  <Space direction="vertical" size={10} style={{ width: '100%' }}>
                    <Typography.Text type="secondary">
                      {environment.kind === 'remote_copy' ? `${TEXT.remotePrefix}: ${environment.sshTarget}` : TEXT.localOnly}
                    </Typography.Text>
                    <Typography.Text>{TEXT.localConfig}: {environment.localConfigPath}</Typography.Text>
                    {environment.remoteConfigPath ? (
                      <Typography.Text>{TEXT.remoteConfig}: {environment.remoteConfigPath}</Typography.Text>
                    ) : null}
                    <Space wrap>
                      <Button
                        size="small"
                        icon={<PlayCircleOutlined />}
                        disabled={isActive}
                        onClick={() => {
                          void runEnvironmentAction(TEXT.loadingSwitch, () => client.activateEnvironment(environment.id), TEXT.switched);
                        }}
                      >
                        {TEXT.activate}
                      </Button>
                      <Button size="small" icon={<EditOutlined />} onClick={() => openEdit(environment)}>
                        {TEXT.edit}
                      </Button>
                      {environment.kind === 'remote_copy' ? (
                        <>
                          <Button
                            size="small"
                            icon={<CloudDownloadOutlined />}
                            onClick={() => {
                              void runEnvironmentAction(TEXT.loadingPull, () => client.pullEnvironment(environment.id), TEXT.pulled);
                            }}
                          >
                            {TEXT.pull}
                          </Button>
                          <Button
                            size="small"
                            icon={<CloudUploadOutlined />}
                            onClick={() => {
                              void runEnvironmentAction(TEXT.loadingPush, () => client.pushEnvironment(environment.id), TEXT.pushed);
                            }}
                          >
                            {TEXT.push}
                          </Button>
                        </>
                      ) : null}
                    </Space>
                  </Space>
                </Card>
              );
            })}
          </Space>
        ) : (
          <Table
            rowKey="id"
            loading={query.loading}
            dataSource={environments}
            columns={columns}
            pagination={false}
          />
        )}
      </Card>

      <Drawer
        title={editing ? `${TEXT.editEnv} ${editing.id}` : TEXT.createEnv}
        open={drawerOpen}
        width={isMobile ? '100%' : 520}
        onClose={() => setDrawerOpen(false)}
        extra={(
          <Button
            size={isMobile ? 'small' : 'middle'}
            type="primary"
            onClick={async () => {
              try {
                const values = await form.validateFields();
                await client.saveEnvironment(values);
                await reloadAll();
                setDrawerOpen(false);
                message.success(TEXT.saved);
              } catch (error) {
                if (error instanceof Error) {
                  message.error(error.message);
                }
              }
            }}
          >
            {TEXT.save}
          </Button>
        )}
        styles={isMobile ? { body: { padding: 16 } } : undefined}
      >
        <Form form={form} layout="vertical">
          <Form.Item name="id" label={TEXT.envId} rules={[{ required: true, message: TEXT.idRequired }]}>
            <Input disabled={Boolean(editing)} placeholder={TEXT.exampleEnvId} />
          </Form.Item>
          <Form.Item name="name" label={TEXT.envName} rules={[{ required: true, message: TEXT.nameRequired }]}>
            <Input placeholder={TEXT.exampleEnvName} />
          </Form.Item>
          <Form.Item name="kind" label={TEXT.envKind} rules={[{ required: true, message: TEXT.kindRequired }]}>
            <Select
              options={[
                { label: TEXT.localKind, value: 'local' },
                { label: TEXT.remoteKind, value: 'remote_copy' },
              ]}
            />
          </Form.Item>
          <Form.Item
            name="localConfigPath"
            label={TEXT.localPath}
            rules={[{ required: true, message: TEXT.localPathRequired }]}
          >
            <Input placeholder={TEXT.exampleLocalPath} />
          </Form.Item>
          <Form.Item shouldUpdate noStyle>
            {() => form.getFieldValue('kind') === 'remote_copy' ? (
              <>
                <Form.Item name="sshTarget" label={TEXT.sshTarget} rules={[{ required: true, message: TEXT.sshRequired }]}>
                  <Input placeholder={TEXT.exampleSsh} />
                </Form.Item>
                <Form.Item
                  name="remoteConfigPath"
                  label={TEXT.remotePath}
                  rules={[{ required: true, message: TEXT.remotePathRequired }]}
                >
                  <Input placeholder={TEXT.exampleRemotePath} />
                </Form.Item>
                <Form.Item name="backupBeforePush" label={TEXT.backupBeforePush} valuePropName="checked">
                  <Switch />
                </Form.Item>
              </>
            ) : null}
          </Form.Item>
          <Form.Item name="description" label={TEXT.description}>
            <Input.TextArea autoSize={{ minRows: 3, maxRows: 6 }} placeholder={TEXT.exampleDesc} />
          </Form.Item>
        </Form>
      </Drawer>
    </Space>
  );
}
