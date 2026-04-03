import { LinkOutlined, ThunderboltOutlined } from '@ant-design/icons';
import { Alert, App, Button, Card, Input, Select, Space, Tabs, Typography } from 'antd';
import type { AiConfigSnapshot } from '@openclaw-web-panel/admin-contract';
import { useEffect, useMemo, useState } from 'react';
import { useAdminClient } from '../../app/AdminClientContext.js';
import { KIMI_ENDPOINT, KIMI_MODELS, VOLCENGINE_ENDPOINT, VOLCENGINE_MODELS, type ProviderModelOption } from './presets.js';

type QuickSetupTab = 'volcengine' | 'kimi' | 'custom';

function findProviderModel(
  snapshot: AiConfigSnapshot | undefined,
  providerId: string,
  fallbackModelId: string,
) {
  const providerModels = (snapshot?.models || []).filter((item) => item.providerId === providerId);
  return providerModels[0] || {
    providerId,
    modelId: fallbackModelId,
    baseUrl: providerId === 'volcengine' ? VOLCENGINE_ENDPOINT : KIMI_ENDPOINT,
    apiKey: '',
  };
}

function optionLabel(options: ProviderModelOption[], modelId: string): string {
  return options.find((item) => item.value === modelId)?.label || modelId;
}

function isValidProvider(value: string) {
  return /^[a-zA-Z][a-zA-Z0-9_-]*$/.test(value);
}

function isValidUrl(value: string) {
  try {
    new URL(value);
    return true;
  } catch {
    return false;
  }
}

export function ProviderQuickSetupCard({
  snapshot,
  onChanged,
}: {
  snapshot?: AiConfigSnapshot;
  onChanged: () => Promise<void>;
}) {
  const client = useAdminClient();
  const { message } = App.useApp();
  const [activeTab, setActiveTab] = useState<QuickSetupTab>('volcengine');
  const [volcengineModelId, setVolcengineModelId] = useState(VOLCENGINE_MODELS[0].value);
  const [volcengineApiKey, setVolcengineApiKey] = useState('');
  const [kimiModelId, setKimiModelId] = useState(KIMI_MODELS[0].value);
  const [kimiApiKey, setKimiApiKey] = useState('');
  const [customProvider, setCustomProvider] = useState('');
  const [customBaseUrl, setCustomBaseUrl] = useState('');
  const [customModelId, setCustomModelId] = useState('');
  const [customApiKey, setCustomApiKey] = useState('');
  const [savingTab, setSavingTab] = useState<QuickSetupTab | null>(null);
  const [testingTab, setTestingTab] = useState<QuickSetupTab | null>(null);
  const [keyAction, setKeyAction] = useState<string | null>(null);

  useEffect(() => {
    const volcengineModel = findProviderModel(snapshot, 'volcengine', VOLCENGINE_MODELS[0].value);
    setVolcengineModelId(volcengineModel.modelId);
    setVolcengineApiKey(volcengineModel.apiKey || '');

    const kimiModel = findProviderModel(snapshot, 'kimi', KIMI_MODELS[0].value);
    setKimiModelId(kimiModel.modelId);
    setKimiApiKey(kimiModel.apiKey || '');

    const customModel = (snapshot?.models || []).find((item) => !['volcengine', 'kimi'].includes(item.providerId));
    if (customModel) {
      setCustomProvider(customModel.providerId);
      setCustomBaseUrl(customModel.baseUrl || '');
      setCustomModelId(customModel.modelId);
      setCustomApiKey(customModel.apiKey || '');
    }
  }, [snapshot]);

  const helperText = useMemo(() => (
    <Alert
      type="info"
      showIcon
      message="网页读取 Key 说明"
      description="这项能力会在当前 web 服务所在机器上拉起本地 Edge/Chrome 浏览器，然后尝试读取提供商控制台里的 Key。若服务部署在远程服务器，请优先手动复制 Key。"
      style={{ marginBottom: 16 }}
    />
  ), []);

  const handleProviderKeyAction = async (providerId: 'volcengine' | 'kimi', action: 'create' | 'fetch') => {
    try {
      setKeyAction(`${providerId}:${action}`);
      const result = await client.runAiProviderKeyAction(providerId, action);
      if (result.apiKey) {
        if (providerId === 'volcengine') {
          setVolcengineApiKey(result.apiKey);
        } else {
          setKimiApiKey(result.apiKey);
        }
        message.success('已自动读取并回填 API Key');
        return;
      }

      if (result.needLogin) {
        message.warning(result.message);
        return;
      }

      if (result.noKeys) {
        message.warning(result.message);
        return;
      }

      message.info(result.message);
    } catch (error) {
      message.error(error instanceof Error ? error.message : '网页读取 Key 失败');
    } finally {
      setKeyAction(null);
    }
  };

  const savePreset = async (tab: QuickSetupTab) => {
    try {
      setSavingTab(tab);
      if (tab === 'volcengine') {
        if (!volcengineApiKey.trim()) {
          message.error('请先填写火山引擎 API Key');
          return;
        }
        await client.saveAiModel({
          providerId: 'volcengine',
          modelId: volcengineModelId,
          modelName: optionLabel(VOLCENGINE_MODELS, volcengineModelId),
          baseUrl: VOLCENGINE_ENDPOINT,
          apiKey: volcengineApiKey.trim(),
          api: 'openai-completions',
          setDefault: true,
        });
        await onChanged();
        message.success('火山引擎配置已保存');
        return;
      }

      if (tab === 'kimi') {
        if (!kimiApiKey.trim()) {
          message.error('请先填写 KIMI API Key');
          return;
        }
        await client.saveAiModel({
          providerId: 'kimi',
          modelId: kimiModelId,
          modelName: optionLabel(KIMI_MODELS, kimiModelId),
          baseUrl: KIMI_ENDPOINT,
          apiKey: kimiApiKey.trim(),
          api: 'openai-completions',
          setDefault: true,
        });
        await onChanged();
        message.success('KIMI 配置已保存');
        return;
      }

      if (!customProvider.trim() || !isValidProvider(customProvider.trim())) {
        message.error('请输入合法的服务商标识（Provider）');
        return;
      }
      if (!customBaseUrl.trim() || !isValidUrl(customBaseUrl.trim())) {
        message.error('请输入合法的 API URL（接口地址）');
        return;
      }
      if (!customModelId.trim()) {
        message.error('请输入模型 ID');
        return;
      }
      if (!customApiKey.trim()) {
        message.error('请输入 API Key');
        return;
      }

      await client.saveAiModel({
        providerId: customProvider.trim(),
        modelId: customModelId.trim(),
        modelName: customModelId.trim(),
        baseUrl: customBaseUrl.trim(),
        apiKey: customApiKey.trim(),
        api: 'openai-completions',
        setDefault: true,
      });
      await onChanged();
      message.success('自定义服务商配置已保存');
    } catch (error) {
      message.error(error instanceof Error ? error.message : '保存失败');
    } finally {
      setSavingTab(null);
    }
  };

  const testPreset = async (tab: QuickSetupTab) => {
    try {
      setTestingTab(tab);
      if (tab === 'volcengine') {
        await client.testAiConnection({
          model: volcengineModelId,
          apiKey: volcengineApiKey.trim(),
          baseUrl: VOLCENGINE_ENDPOINT,
          api: 'openai-completions',
        });
        message.success('火山引擎连接测试成功');
        return;
      }

      if (tab === 'kimi') {
        await client.testAiConnection({
          model: kimiModelId,
          apiKey: kimiApiKey.trim(),
          baseUrl: KIMI_ENDPOINT,
          api: 'openai-completions',
        });
        message.success('KIMI 连接测试成功');
        return;
      }

      await client.testAiConnection({
        model: customModelId.trim(),
        apiKey: customApiKey.trim(),
        baseUrl: customBaseUrl.trim(),
        api: 'openai-completions',
      });
      message.success('自定义服务商连接测试成功');
    } catch (error) {
      message.error(error instanceof Error ? error.message : '连接测试失败');
    } finally {
      setTestingTab(null);
    }
  };

  return (
    <Card
      title={(
        <Space>
          <ThunderboltOutlined />
          <span>服务商快捷接入（Provider）</span>
        </Space>
      )}
    >
      {helperText}
      <Tabs
        activeKey={activeTab}
        onChange={(key) => setActiveTab(key as QuickSetupTab)}
        items={[
          {
            key: 'volcengine',
            label: '火山引擎',
            children: (
              <Space direction="vertical" size={16} style={{ width: '100%' }}>
                <div>
                  <Typography.Text strong>API 地址</Typography.Text>
                  <div>
                    <Typography.Text type="secondary">{VOLCENGINE_ENDPOINT}</Typography.Text>
                  </div>
                </div>
                <div>
                  <Typography.Text strong>模型</Typography.Text>
                  <Select
                    style={{ width: '100%', marginTop: 8 }}
                    value={volcengineModelId}
                    onChange={setVolcengineModelId}
                    options={VOLCENGINE_MODELS.map((item) => ({
                      value: item.value,
                      label: `${item.label} · ${item.desc}`,
                    }))}
                  />
                </div>
                <div>
                  <Space style={{ marginBottom: 8 }} wrap>
                    <Typography.Text strong>API Key</Typography.Text>
                    <Button
                      type="link"
                      icon={<LinkOutlined />}
                      onClick={() => {
                        void handleProviderKeyAction('volcengine', 'create');
                      }}
                      loading={keyAction === 'volcengine:create'}
                    >
                      去火山引擎创建
                    </Button>
                    <Button
                      type="link"
                      icon={<LinkOutlined />}
                      onClick={() => {
                        void handleProviderKeyAction('volcengine', 'fetch');
                      }}
                      loading={keyAction === 'volcengine:fetch'}
                    >
                      网页读取 Key
                    </Button>
                  </Space>
                  <Input.Password
                    value={volcengineApiKey}
                    onChange={(event) => setVolcengineApiKey(event.target.value)}
                    placeholder="请输入或自动读取火山引擎 API Key"
                  />
                </div>
                <Space>
                  <Button type="primary" loading={savingTab === 'volcengine'} onClick={() => {
                    void savePreset('volcengine');
                  }}>
                    保存配置
                  </Button>
                  <Button loading={testingTab === 'volcengine'} onClick={() => {
                    void testPreset('volcengine');
                  }}>
                    测试连接
                  </Button>
                </Space>
              </Space>
            ),
          },
          {
            key: 'kimi',
            label: 'KIMI',
            children: (
              <Space direction="vertical" size={16} style={{ width: '100%' }}>
                <div>
                  <Typography.Text strong>API 地址</Typography.Text>
                  <div>
                    <Typography.Text type="secondary">{KIMI_ENDPOINT}</Typography.Text>
                  </div>
                </div>
                <div>
                  <Typography.Text strong>模型</Typography.Text>
                  <Select
                    style={{ width: '100%', marginTop: 8 }}
                    value={kimiModelId}
                    onChange={setKimiModelId}
                    options={KIMI_MODELS.map((item) => ({
                      value: item.value,
                      label: `${item.label} · ${item.desc}`,
                    }))}
                  />
                </div>
                <div>
                  <Space style={{ marginBottom: 8 }} wrap>
                    <Typography.Text strong>API Key</Typography.Text>
                    <Button
                      type="link"
                      icon={<LinkOutlined />}
                      onClick={() => {
                        void handleProviderKeyAction('kimi', 'create');
                      }}
                      loading={keyAction === 'kimi:create'}
                    >
                      网页读取 Key
                    </Button>
                  </Space>
                  <Input.Password
                    value={kimiApiKey}
                    onChange={(event) => setKimiApiKey(event.target.value)}
                    placeholder="请输入或自动读取 KIMI API Key"
                  />
                </div>
                <Space>
                  <Button type="primary" loading={savingTab === 'kimi'} onClick={() => {
                    void savePreset('kimi');
                  }}>
                    保存配置
                  </Button>
                  <Button loading={testingTab === 'kimi'} onClick={() => {
                    void testPreset('kimi');
                  }}>
                    测试连接
                  </Button>
                </Space>
              </Space>
            ),
          },
          {
            key: 'custom',
            label: '自定义',
            children: (
              <Space direction="vertical" size={16} style={{ width: '100%' }}>
                <div>
                  <Typography.Text strong>服务商标识（Provider）</Typography.Text>
                  <Input
                    value={customProvider}
                    onChange={(event) => setCustomProvider(event.target.value)}
                    placeholder="例如 deepseek"
                    style={{ marginTop: 8 }}
                  />
                </div>
                <div>
                  <Typography.Text strong>API URL（接口地址）</Typography.Text>
                  <Input
                    value={customBaseUrl}
                    onChange={(event) => setCustomBaseUrl(event.target.value)}
                    placeholder="例如 https://api.example.com/v1"
                    style={{ marginTop: 8 }}
                  />
                </div>
                <div>
                  <Typography.Text strong>模型 ID</Typography.Text>
                  <Input
                    value={customModelId}
                    onChange={(event) => setCustomModelId(event.target.value)}
                    placeholder="例如 gpt-4.1-mini"
                    style={{ marginTop: 8 }}
                  />
                </div>
                <div>
                  <Typography.Text strong>API Key</Typography.Text>
                  <Input.Password
                    value={customApiKey}
                    onChange={(event) => setCustomApiKey(event.target.value)}
                    placeholder="请输入 API Key"
                    style={{ marginTop: 8 }}
                  />
                </div>
                <Space>
                  <Button type="primary" loading={savingTab === 'custom'} onClick={() => {
                    void savePreset('custom');
                  }}>
                    保存配置
                  </Button>
                  <Button loading={testingTab === 'custom'} onClick={() => {
                    void testPreset('custom');
                  }}>
                    测试连接
                  </Button>
                </Space>
              </Space>
            ),
          },
        ]}
      />
    </Card>
  );
}
