import { App, Space } from 'antd';
import type { AiConfigSnapshot, AiModelInfo, AiSaveInput } from '@openclaw-web-panel/admin-contract';
import { useState } from 'react';
import { useAdminClient } from '../../app/AdminClientContext.js';
import { ModelEditorDrawer } from '../../components/ai/ModelEditorDrawer.js';
import { ModelListCard } from '../../components/ai/ModelListCard.js';
import { ProviderListCard } from '../../components/ai/ProviderListCard.js';
import { buildProviderRows } from '../../components/ai/utils.js';

export function AiModelManagerTab({
  snapshot,
  loading,
  onChanged,
}: {
  snapshot?: AiConfigSnapshot;
  loading: boolean;
  onChanged: () => Promise<void>;
}) {
  const client = useAdminClient();
  const { message } = App.useApp();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editing, setEditing] = useState<AiModelInfo | null>(null);
  const [saving, setSaving] = useState(false);
  const [testing, setTesting] = useState(false);

  const models = snapshot?.models || [];
  const defaultModel = snapshot?.defaultModel || '';
  const providers = buildProviderRows(models, defaultModel);

  const openCreate = () => {
    setEditing(null);
    setDrawerOpen(true);
  };

  const openEdit = (record: AiModelInfo) => {
    setEditing(record);
    setDrawerOpen(true);
  };

  const handleSave = async (values: AiSaveInput) => {
    try {
      setSaving(true);
      await client.saveAiModel(values);
      await onChanged();
      setDrawerOpen(false);
      message.success(editing ? '模型已更新' : '模型已新增');
    } catch (error) {
      message.error(error instanceof Error ? error.message : '保存失败');
    } finally {
      setSaving(false);
    }
  };

  const handleTest = async (values: AiSaveInput) => {
    try {
      setTesting(true);
      await client.testAiConnection({
        model: values.modelId,
        apiKey: values.apiKey,
        baseUrl: values.baseUrl,
        api: values.api,
      });
      message.success('连接测试成功');
    } catch (error) {
      message.error(error instanceof Error ? error.message : '连接测试失败');
    } finally {
      setTesting(false);
    }
  };

  return (
    <Space direction="vertical" size={16} style={{ width: '100%' }}>
      <ProviderListCard
        providers={providers}
        loading={loading}
        onDelete={(providerId) => {
          void (async () => {
            try {
              await client.deleteAiProvider(providerId);
              await onChanged();
              message.success(`服务商 ${providerId} 已删除`);
            } catch (error) {
              message.error(error instanceof Error ? error.message : '删除服务商失败');
            }
          })();
        }}
      />

      <ModelListCard
        models={models}
        defaultModel={defaultModel}
        loading={loading}
        onCreate={openCreate}
        onEdit={openEdit}
        onSetDefault={(record) => {
          void (async () => {
            try {
              await client.setDefaultAiModel(record.fullName);
              await onChanged();
              message.success(`已设置 ${record.fullName} 为默认模型`);
            } catch (error) {
              message.error(error instanceof Error ? error.message : '设置默认模型失败');
            }
          })();
        }}
        onDelete={(record) => {
          void (async () => {
            try {
              await client.deleteAiModel(record.fullName);
              await onChanged();
              message.success(`模型 ${record.fullName} 已删除`);
            } catch (error) {
              message.error(error instanceof Error ? error.message : '删除模型失败');
            }
          })();
        }}
      />

      <ModelEditorDrawer
        open={drawerOpen}
        editing={editing}
        saving={saving}
        testing={testing}
        onClose={() => setDrawerOpen(false)}
        onSave={handleSave}
        onTest={handleTest}
      />
    </Space>
  );
}
