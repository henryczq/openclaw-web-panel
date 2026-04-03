import { useEffect, useMemo, useState } from 'react';
import { Alert, Button, Card, Descriptions, Empty, Input, Space, Tabs, Tag, Typography } from 'antd';
import type { WorkspaceDocDetail, WorkspaceDocFileName } from '@openclaw-web-panel/admin-contract';
import { WORKSPACE_DOC_FILE_ORDER, WORKSPACE_DOC_META } from './workspace-doc-meta.js';
import { parseWorkspaceDocSections, replaceWorkspaceDocSection } from './workspace-doc-sections.js';

export function WorkspaceDocEditorCard({
  detail,
  saving,
  builtinLoading,
  translating,
  onSave,
  onApplyBuiltinTemplate,
  onTranslate,
}: {
  detail: WorkspaceDocDetail | null;
  saving: boolean;
  builtinLoading: boolean;
  translating: boolean;
  onSave: (input: { workspacePath: string; fileName: WorkspaceDocFileName; content: string }) => Promise<void>;
  onApplyBuiltinTemplate: (fileName: WorkspaceDocFileName) => Promise<string>;
  onTranslate: (input: { workspacePath: string; fileName: WorkspaceDocFileName; content: string }) => Promise<string>;
}) {
  const [activeFileName, setActiveFileName] = useState<WorkspaceDocFileName>('AGENTS.md');
  const [activeEditorTab, setActiveEditorTab] = useState('full');
  const [drafts, setDrafts] = useState<Record<string, string>>({});

  useEffect(() => {
    if (!detail) {
      return;
    }

    const nextDrafts: Record<string, string> = {};
    for (const file of detail.files) {
      nextDrafts[file.name] = file.content;
    }
    setDrafts(nextDrafts);

    setActiveFileName((current) => (
      detail.files.some((file) => file.name === current)
        ? current
        : detail.files.find((file) => file.exists)?.name || 'AGENTS.md'
    ));
    setActiveEditorTab('full');
  }, [detail]);

  const activeFile = useMemo(
    () => detail?.files.find((file) => file.name === activeFileName) || null,
    [activeFileName, detail],
  );

  const draftContent = activeFile ? drafts[activeFile.name] ?? activeFile.content : '';
  const sections = useMemo(() => parseWorkspaceDocSections(draftContent), [draftContent]);
  const meta = activeFile ? WORKSPACE_DOC_META[activeFile.name] : null;
  const dirty = activeFile ? draftContent !== activeFile.content : false;

  if (!detail || !activeFile || !meta) {
    return (
      <Card title="工作空间文件编辑">
        <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="先从左侧选择一个工作空间。" />
      </Card>
    );
  }

  return (
    <Card
      title={(
        <Space wrap size={[8, 8]}>
          <span>空间文件编辑</span>
          <Tag color="blue">{detail.workspace.displayName}</Tag>
          <Typography.Text type="secondary">{detail.workspace.workspacePath}</Typography.Text>
        </Space>
      )}
      extra={(
        <Space>
          <Button
            loading={builtinLoading}
            onClick={() => {
              void onApplyBuiltinTemplate(activeFile.name)
                .then((nextContent) => {
                  setDrafts((current) => ({
                    ...current,
                    [activeFile.name]: nextContent,
                  }));
                  setActiveEditorTab('full');
                })
                .catch(() => undefined);
            }}
          >
            应用内置中文
          </Button>
          <Button
            loading={translating}
            onClick={() => {
              void onTranslate({
                workspacePath: detail.workspace.workspacePath,
                fileName: activeFile.name,
                content: draftContent,
              })
                .then((nextContent) => {
                  setDrafts((current) => ({
                    ...current,
                    [activeFile.name]: nextContent,
                  }));
                  setActiveEditorTab('full');
                })
                .catch(() => undefined);
            }}
          >
            在线转中文
          </Button>
          <Button
            onClick={() => {
              setDrafts((current) => ({
                ...current,
                [activeFile.name]: activeFile.content,
              }));
              setActiveEditorTab('full');
            }}
            disabled={!dirty}
          >
            恢复当前文件
          </Button>
          <Button
            type="primary"
            loading={saving}
            disabled={!dirty}
            onClick={() => {
              void onSave({
                workspacePath: detail.workspace.workspacePath,
                fileName: activeFile.name,
                content: draftContent,
              });
            }}
          >
            保存当前文件
          </Button>
        </Space>
      )}
    >
      <Space direction="vertical" size={16} style={{ width: '100%' }}>
        <Tabs
          activeKey={activeFileName}
          onChange={(nextKey) => {
            setActiveFileName(nextKey as WorkspaceDocFileName);
            setActiveEditorTab('full');
          }}
          items={WORKSPACE_DOC_FILE_ORDER.map((fileName) => {
            const file = detail.files.find((item) => item.name === fileName);
            return {
              key: fileName,
              label: (
                <Space size={4}>
                  <span>{fileName}</span>
                  {file?.exists ? null : <Tag color="default">缺失</Tag>}
                </Space>
              ),
            };
          })}
        />

        <Alert
          type="info"
          showIcon
          message={`${meta.title}：${meta.purpose}`}
          description={(
            <Space direction="vertical" size={6} style={{ width: '100%' }}>
              <Typography.Text>建议关注角度：{meta.angles.join('、')}</Typography.Text>
              {meta.tips.map((tip) => (
                <Typography.Text key={tip} type="secondary">{tip}</Typography.Text>
              ))}
            </Space>
          )}
        />

        <Descriptions size="small" bordered column={2}>
          <Descriptions.Item label="文件路径" span={2}>{activeFile.path}</Descriptions.Item>
          <Descriptions.Item label="存在状态">{activeFile.exists ? '已存在' : '尚未创建，保存后会创建'}</Descriptions.Item>
          <Descriptions.Item label="最近修改">{activeFile.updatedAt || '-'}</Descriptions.Item>
        </Descriptions>

        <Tabs
          activeKey={activeEditorTab}
          onChange={setActiveEditorTab}
          items={[
            {
              key: 'full',
              label: '完整内容',
              children: (
                <Input.TextArea
                  value={draftContent}
                  onChange={(event) => {
                    const nextValue = event.target.value;
                    setDrafts((current) => ({
                      ...current,
                      [activeFile.name]: nextValue,
                    }));
                  }}
                  rows={24}
                  spellCheck={false}
                />
              ),
            },
            ...sections.map((section, sectionIndex) => ({
              key: section.key,
              label: section.title,
              children: (
                <Space direction="vertical" size={12} style={{ width: '100%' }}>
                  <Alert
                    type="warning"
                    showIcon
                    message={`正在编辑章节：${section.title}`}
                    description="这里修改的是当前 ## 标题下的正文内容，保存时会自动回写到整篇文档。"
                  />
                  <Input.TextArea
                    value={section.body}
                    onChange={(event) => {
                      const nextContent = replaceWorkspaceDocSection(
                        draftContent,
                        sectionIndex,
                        event.target.value,
                      );
                      setDrafts((current) => ({
                        ...current,
                        [activeFile.name]: nextContent,
                      }));
                    }}
                    rows={18}
                    spellCheck={false}
                  />
                </Space>
              ),
            })),
          ]}
        />
      </Space>
    </Card>
  );
}
