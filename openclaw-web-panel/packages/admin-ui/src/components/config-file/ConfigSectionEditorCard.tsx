import { ReloadOutlined, SaveOutlined } from '@ant-design/icons';
import { Button, Card, Input, Space, Typography } from 'antd';
import type { ChangeEvent } from 'react';
import type { ConfigSectionSnapshot } from '@openclaw-web-panel/admin-contract';

export function ConfigSectionEditorCard({
  section,
  value,
  loading,
  saving,
  onChange,
  onReload,
  onSave,
}: {
  section: ConfigSectionSnapshot;
  value: string;
  loading: boolean;
  saving: boolean;
  onChange: (value: string) => void;
  onReload: () => void;
  onSave: () => void;
}) {
  return (
    <Card
      title={section.title}
      extra={(
        <Space>
          <Button icon={<ReloadOutlined />} onClick={onReload}>
            重新加载
          </Button>
          <Button type="primary" icon={<SaveOutlined />} loading={saving} onClick={onSave}>
            保存配置
          </Button>
        </Space>
      )}
    >
      <Space direction="vertical" size={12} style={{ width: '100%' }}>
        <Typography.Text type="secondary">{section.description}</Typography.Text>
        <Typography.Text type="secondary">当前路径: {section.path || '未读取到配置路径'}</Typography.Text>
        <Input.TextArea
          value={value}
          onChange={(event: ChangeEvent<HTMLTextAreaElement>) => onChange(event.target.value)}
          autoSize={{ minRows: section.id === 'all' ? 24 : 20 }}
          readOnly={loading}
          styles={{
            textarea: {
              fontFamily: 'Consolas, "Courier New", monospace',
              fontSize: 13,
            },
          }}
        />
      </Space>
    </Card>
  );
}
