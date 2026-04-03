import { SaveOutlined } from '@ant-design/icons';
import { Button, Card, Form, Space, Typography, type FormInstance } from 'antd';
import type { FeishuAccount, PolicyOptionGroup } from '@openclaw-web-panel/admin-contract';
import { FeishuConfigFields } from '../../../components/feishu/FeishuConfigFields.js';
import { FeishuGroupOverridesManager } from '../../../components/feishu/FeishuGroupOverridesManager.js';
import type { FeishuFormValues } from '../../../components/feishu/feishuFormUtils.js';
import type { ChannelPluginGuardProps } from '../shared/channelPluginGuard.js';

export function FeishuIntroHeader() {
  return (
    <div>
      <Typography.Title level={2} style={{ marginBottom: 4 }}>
        飞书默认配置与多账号管理
      </Typography.Title>
      <Typography.Text type="secondary">
        默认配置对应 `default` 账号，命名账号会单独写入 `channels.feishu.accounts`，保持和插件的多账号结构一致。
      </Typography.Text>
    </div>
  );
}

export function FeishuDefaultConfigCard(props: {
  form: FormInstance<FeishuFormValues>;
  configPath?: string;
  policyOptions: PolicyOptionGroup;
  onSave: () => void;
} & ChannelPluginGuardProps) {
  const {
    form,
    configPath,
    policyOptions,
    pluginInstalled,
    pluginEnabled,
    pluginName,
    adminUrl,
    onOpenChannelPlugins,
    onSave,
  } = props;

  return (
    <Card
      title="默认配置"
      extra={(
        <Space>
          {adminUrl ? (
            <Button href={adminUrl} target="_blank" rel="noreferrer">
              打开官方后台
            </Button>
          ) : null}
          <Button type="primary" icon={<SaveOutlined />} onClick={onSave}>
            保存默认配置
          </Button>
        </Space>
      )}
    >
      <Space direction="vertical" size={12} style={{ width: '100%' }}>
        <Typography.Text type="secondary">当前配置路径: {configPath || '未读取到配置路径'}</Typography.Text>
        <Form form={form} layout="vertical">
          <FeishuConfigFields
            policyOptions={policyOptions}
            pluginInstalled={pluginInstalled}
            pluginEnabled={pluginEnabled}
            pluginName={pluginName}
            onOpenChannelPlugins={onOpenChannelPlugins}
          />
        </Form>
      </Space>
    </Card>
  );
}

export function FeishuGroupOverridesSection(props: {
  account: FeishuAccount;
  policyOptions: PolicyOptionGroup;
  onChanged: () => Promise<void>;
}) {
  const { account, policyOptions, onChanged } = props;
  return <FeishuGroupOverridesManager account={account} policyOptions={policyOptions} onChanged={onChanged} />;
}
