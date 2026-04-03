import { Alert, App, Space, Tabs, Typography } from 'antd';
import { useEffect, useMemo, useState } from 'react';
import type { ConfigSectionId, ConfigSectionSnapshot } from '@openclaw-web-panel/admin-contract';
import { useAdminClient } from '../app/AdminClientContext.js';
import { ConfigBackupsCard } from '../components/config-file/ConfigBackupsCard.js';
import { ConfigSectionEditorCard } from '../components/config-file/ConfigSectionEditorCard.js';
import { CONFIG_SECTION_ORDER } from '../components/config-file/constants.js';
import { useAsyncData } from '../hooks/useAsyncData.js';

type SectionMap = Partial<Record<ConfigSectionId, ConfigSectionSnapshot>>;

const EMPTY_SECTION_RAW: Record<ConfigSectionId, string> = {
  all: '',
  channels: '',
  ai: '',
  agents: '',
  plugins: '',
};

const TEXT = {
  title: '\u914d\u7f6e\u6587\u4ef6',
  desc: '\u8fd9\u91cc\u76f4\u63a5\u8bfb\u53d6\u5e76\u7f16\u8f91\u5f53\u524d\u73af\u5883\u5bf9\u5e94\u7684 openclaw.json\u3002\u9664\u4e86\u5168\u90e8\u914d\u7f6e\u5916\uff0c\u5176\u4f59\u9875\u7b7e\u53ea\u5c55\u793a\u5bf9\u5e94\u7247\u6bb5\uff0c\u4fdd\u5b58\u524d\u4f1a\u81ea\u52a8\u751f\u6210\u5907\u4efd\u3002',
  savedAll: '\u5b8c\u6574\u914d\u7f6e\u5df2\u4fdd\u5b58',
  savedSuffix: '\u5df2\u4fdd\u5b58',
  saveFailed: '\u4fdd\u5b58\u5931\u8d25',
  restoreFailed: '\u6062\u590d\u5931\u8d25',
  restoredPrefix: '\u5df2\u6062\u590d\u5907\u4efd',
} as const;

export function ConfigPage({
  onConfigSaved,
}: {
  onConfigSaved?: () => void;
}) {
  const client = useAdminClient();
  const { message } = App.useApp();
  const sectionsQuery = useAsyncData(() => client.getConfigSections());
  const backupQuery = useAsyncData(() => client.listConfigBackups());
  const [rawBySection, setRawBySection] = useState<Record<ConfigSectionId, string>>(EMPTY_SECTION_RAW);
  const [savingSectionId, setSavingSectionId] = useState<ConfigSectionId | null>(null);

  useEffect(() => {
    const sections = sectionsQuery.data;
    if (!sections) {
      return;
    }

    setRawBySection((previous) => {
      const next = { ...previous };
      for (const section of sections) {
        next[section.id] = section.raw;
      }
      return next;
    });
  }, [sectionsQuery.data]);

  const sectionMap = useMemo<SectionMap>(() => {
    const sections = sectionsQuery.data || [];
    return sections.reduce<SectionMap>((result, section) => {
      result[section.id] = section;
      return result;
    }, {});
  }, [sectionsQuery.data]);

  const orderedSections = useMemo(
    () => CONFIG_SECTION_ORDER.map((sectionId) => sectionMap[sectionId]).filter(Boolean) as ConfigSectionSnapshot[],
    [sectionMap],
  );

  const reloadAll = async () => {
    await Promise.all([
      sectionsQuery.reload(),
      backupQuery.reload(),
    ]);
    onConfigSaved?.();
  };

  const handleSave = async (sectionId: ConfigSectionId) => {
    try {
      setSavingSectionId(sectionId);
      await client.saveConfigSection(sectionId, rawBySection[sectionId]);
      await reloadAll();
      message.success(
        sectionId === 'all'
          ? TEXT.savedAll
          : `${sectionMap[sectionId]?.title || sectionId} ${TEXT.savedSuffix}`,
      );
    } catch (error) {
      message.error(error instanceof Error ? error.message : TEXT.saveFailed);
    } finally {
      setSavingSectionId(null);
    }
  };

  const handleRestore = async (name: string) => {
    try {
      await client.restoreConfigBackup(name);
      await reloadAll();
      message.success(`${TEXT.restoredPrefix} ${name}`);
    } catch (error) {
      message.error(error instanceof Error ? error.message : TEXT.restoreFailed);
    }
  };

  return (
    <Space direction="vertical" size={16} style={{ width: '100%' }}>
      <div>
        <Typography.Title level={2} style={{ marginBottom: 4 }}>
          {TEXT.title}
        </Typography.Title>
        <Typography.Text type="secondary">{TEXT.desc}</Typography.Text>
      </div>

      {sectionsQuery.error ? <Alert type="error" showIcon message={sectionsQuery.error} /> : null}

      <Tabs
        items={orderedSections.map((section) => ({
          key: section.id,
          label: section.title,
          children: (
            <ConfigSectionEditorCard
              section={section}
              value={rawBySection[section.id]}
              loading={sectionsQuery.loading}
              saving={savingSectionId === section.id}
              onChange={(value) => {
                setRawBySection((previous) => ({
                  ...previous,
                  [section.id]: value,
                }));
              }}
              onReload={() => {
                void sectionsQuery.reload().catch(() => undefined);
              }}
              onSave={() => {
                void handleSave(section.id);
              }}
            />
          ),
        }))}
      />

      <ConfigBackupsCard
        backups={backupQuery.data || []}
        loading={backupQuery.loading}
        onRestore={(name) => {
          void handleRestore(name);
        }}
      />
    </Space>
  );
}
