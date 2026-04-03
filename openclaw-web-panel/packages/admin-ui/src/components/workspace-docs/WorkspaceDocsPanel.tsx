import { App, Alert, Col, Row, Space, Typography } from 'antd';
import { useEffect, useState } from 'react';
import type { WorkspaceDocDetail, WorkspaceDocOverview, WorkspaceSummary } from '@openclaw-web-panel/admin-contract';
import { useAdminClient } from '../../app/AdminClientContext.js';
import { WorkspaceDocEditorCard } from './WorkspaceDocEditorCard.js';
import { WorkspaceDocsListCard } from './WorkspaceDocsListCard.js';

export function WorkspaceDocsPanel({
  overview,
  loading,
  onReloadOverview,
}: {
  overview: WorkspaceDocOverview;
  loading: boolean;
  onReloadOverview: () => Promise<unknown>;
}) {
  const client = useAdminClient();
  const { message } = App.useApp();
  const [selectedPath, setSelectedPath] = useState('');
  const [detail, setDetail] = useState<WorkspaceDocDetail | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState('');
  const [saving, setSaving] = useState(false);
  const [builtinLoading, setBuiltinLoading] = useState(false);
  const [translating, setTranslating] = useState(false);

  useEffect(() => {
    if (overview.workspaces.length === 0) {
      setSelectedPath('');
      setDetail(null);
      return;
    }

    const nextSelected = overview.workspaces.some((item) => item.workspacePath === selectedPath)
      ? selectedPath
      : overview.workspaces[0]?.workspacePath || '';
    if (nextSelected !== selectedPath) {
      setSelectedPath(nextSelected);
    }
  }, [overview.workspaces, selectedPath]);

  useEffect(() => {
    if (!selectedPath) {
      return;
    }

    setDetailLoading(true);
    setDetailError('');
    client.getWorkspaceDocDetail(selectedPath)
      .then((nextDetail) => {
        setDetail(nextDetail);
      })
      .catch((error) => {
        setDetailError(error instanceof Error ? error.message : '加载工作空间失败');
      })
      .finally(() => {
        setDetailLoading(false);
      });
  }, [client, selectedPath]);

  const handleSelectWorkspace = (workspace: WorkspaceSummary) => {
    setSelectedPath(workspace.workspacePath);
  };

  const handleSave = async (input: {
    workspacePath: string;
    fileName: WorkspaceDocDetail['files'][number]['name'];
    content: string;
  }) => {
    try {
      setSaving(true);
      const nextDetail = await client.saveWorkspaceDocFile(input);
      setDetail(nextDetail);
      await onReloadOverview();
      message.success(`${input.fileName} 已保存`);
    } catch (error) {
      message.error(error instanceof Error ? error.message : '保存工作空间文件失败');
    } finally {
      setSaving(false);
    }
  };

  const handleTranslate = async (input: {
    workspacePath: string;
    fileName: WorkspaceDocDetail['files'][number]['name'];
    content: string;
  }) => {
    try {
      setTranslating(true);
      const result = await client.translateWorkspaceDocFile(input);
      message.success(`${result.fileName} 已转为中文，模型：${result.model}`);
      return result.content;
    } catch (error) {
      const messageText = error instanceof Error ? error.message : '在线转中文失败';
      message.error(messageText);
      throw error;
    } finally {
      setTranslating(false);
    }
  };

  const handleApplyBuiltinTemplate = async (fileName: WorkspaceDocDetail['files'][number]['name']) => {
    try {
      setBuiltinLoading(true);
      const result = await client.getWorkspaceDocBuiltinTemplate(fileName);
      message.success(`${result.fileName} 已加载内置中文模板`);
      return result.content;
    } catch (error) {
      const messageText = error instanceof Error ? error.message : '加载内置中文模板失败';
      message.error(messageText);
      throw error;
    } finally {
      setBuiltinLoading(false);
    }
  };

  return (
    <Space direction="vertical" size={16} style={{ width: '100%' }}>
      <Alert
        type="info"
        showIcon
        message="这些文件来自 openclaw-main 的工作空间上下文机制"
        description={(
          <Space direction="vertical" size={4} style={{ width: '100%' }}>
            <Typography.Text>OpenClaw 会把 AGENTS、SOUL、USER、IDENTITY、TOOLS、HEARTBEAT、BOOTSTRAP 这些文件作为工作空间启动资料读取。</Typography.Text>
            <Typography.Text type="secondary">你现在可以先选一个工作空间，再按文件和章节分别编辑；修改后会直接写回对应 workspace 根目录。</Typography.Text>
          </Space>
        )}
      />

      {detailError ? <Alert type="error" showIcon message={detailError} /> : null}

      <Row gutter={[16, 16]} align="top">
        <Col xs={24} lg={9} xl={8}>
          <WorkspaceDocsListCard
            overview={overview}
            selectedPath={selectedPath}
            loading={loading}
            onSelect={handleSelectWorkspace}
          />
        </Col>
        <Col xs={24} lg={15} xl={16}>
          {detailLoading && !detail ? (
            <Alert type="info" showIcon message="正在加载工作空间文件..." />
          ) : (
            <WorkspaceDocEditorCard
              detail={detail}
              saving={saving}
              builtinLoading={builtinLoading}
              translating={translating}
              onSave={handleSave}
              onApplyBuiltinTemplate={handleApplyBuiltinTemplate}
              onTranslate={handleTranslate}
            />
          )}
        </Col>
      </Row>
    </Space>
  );
}
