import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { WorkspaceDocsManager } from './workspace-docs-manager.js';

const tempDirs: string[] = [];

function createTempDir() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'openclaw-workspace-docs-'));
  tempDirs.push(dir);
  return dir;
}

describe('WorkspaceDocsManager', () => {
  afterEach(() => {
    while (tempDirs.length > 0) {
      const dir = tempDirs.pop();
      if (dir) {
        fs.rmSync(dir, { recursive: true, force: true });
      }
    }
  });

  it('lists configured and scanned workspaces together', () => {
    const homeDir = createTempDir();
    const defaultWorkspace = path.join(homeDir, '.openclaw', 'workspace');
    const obsidianWorkspace = path.join(homeDir, '.openclaw', 'ws-obsidian');
    const agentWorkspace = path.join(homeDir, 'agent-space');

    fs.mkdirSync(defaultWorkspace, { recursive: true });
    fs.mkdirSync(obsidianWorkspace, { recursive: true });
    fs.mkdirSync(agentWorkspace, { recursive: true });
    fs.mkdirSync(path.join(defaultWorkspace, '.openclaw'), { recursive: true });
    fs.writeFileSync(path.join(defaultWorkspace, 'AGENTS.md'), '# default\n', 'utf8');
    fs.writeFileSync(path.join(obsidianWorkspace, 'USER.md'), '# user\n', 'utf8');
    fs.writeFileSync(
      path.join(defaultWorkspace, '.openclaw', 'workspace-state.json'),
      JSON.stringify({ setupCompletedAt: '2026-03-25T10:00:00.000Z' }),
      'utf8',
    );

    const store = {
      readParsed: () => ({
        agents: {
          defaults: {
            workspace: defaultWorkspace,
          },
          list: [
            { id: 'main', default: true },
            { id: 'obsidian', workspace: agentWorkspace },
          ],
        },
      }),
    };

    const manager = new WorkspaceDocsManager(store as never, () => homeDir);
    const state = manager.listState();

    expect(state.workspaces.map((item) => item.workspacePath)).toEqual([
      agentWorkspace,
      obsidianWorkspace,
      defaultWorkspace,
    ].sort((left, right) => left.localeCompare(right)));

    const defaultEntry = state.workspaces.find((item) => item.workspacePath === defaultWorkspace);
    expect(defaultEntry?.sources).toContain('config-default');
    expect(defaultEntry?.agentIds).toContain('main');
    expect(defaultEntry?.setupCompleted).toBe(true);

    const scannedEntry = state.workspaces.find((item) => item.workspacePath === obsidianWorkspace);
    expect(scannedEntry?.sources).toContain('home-scan');
    expect(scannedEntry?.files.find((file) => file.name === 'USER.md')?.exists).toBe(true);
  });

  it('reads and saves managed workspace files', () => {
    const homeDir = createTempDir();
    const workspacePath = path.join(homeDir, '.openclaw', 'workspace');
    fs.mkdirSync(workspacePath, { recursive: true });
    fs.writeFileSync(path.join(workspacePath, 'AGENTS.md'), '## Session Startup\nhello\n', 'utf8');

    const manager = new WorkspaceDocsManager({ readParsed: () => ({}) } as never, () => homeDir);

    const detailBefore = manager.getWorkspace(workspacePath);
    expect(detailBefore.files.find((file) => file.name === 'AGENTS.md')?.content).toContain('hello');

    const detailAfter = manager.saveWorkspaceFile({
      workspacePath,
      fileName: 'USER.md',
      content: '# USER.md\n\n- Name: Tester\n',
    });

    expect(detailAfter.files.find((file) => file.name === 'USER.md')?.content).toContain('Tester');
    expect(fs.readFileSync(path.join(workspacePath, 'USER.md'), 'utf8')).toContain('Tester');
  });

  it('translates workspace file content with model manager', async () => {
    const homeDir = createTempDir();
    const workspacePath = path.join(homeDir, '.openclaw', 'workspace');
    fs.mkdirSync(workspacePath, { recursive: true });

    const modelManager = {
      translateToChinese: async (markdown: string, fileName: string) => ({
        content: `# 中文\n\n${fileName}\n${markdown}`,
        model: 'volcengine/deepseek-v3',
      }),
    };

    const manager = new WorkspaceDocsManager(
      { readParsed: () => ({}) } as never,
      () => homeDir,
      modelManager as never,
    );

    const result = await manager.translateWorkspaceFile({
      workspacePath,
      fileName: 'AGENTS.md',
      content: '# AGENTS\n\nHello world',
    });

    expect(result.fileName).toBe('AGENTS.md');
    expect(result.model).toBe('volcengine/deepseek-v3');
    expect(result.content).toContain('Hello world');
    expect(result.message).toContain('已通过 volcengine/deepseek-v3 转换为中文');
  });

  it('reads builtin chinese templates from content directory', () => {
    const homeDir = createTempDir();
    const contentDir = path.join(homeDir, 'content');
    const templateDir = path.join(contentDir, 'workspace-doc-templates');
    fs.mkdirSync(templateDir, { recursive: true });
    fs.writeFileSync(path.join(templateDir, 'SOUL.md'), '# SOUL\n\n中文模板\n', 'utf8');

    const manager = new WorkspaceDocsManager(
      { readParsed: () => ({}) } as never,
      () => homeDir,
      undefined,
      contentDir,
    );

    const result = manager.getBuiltinTemplate('SOUL.md');
    expect(result.fileName).toBe('SOUL.md');
    expect(result.content).toContain('中文模板');
    expect(result.sourcePath).toContain(path.join('workspace-doc-templates', 'SOUL.md'));
  });
});
