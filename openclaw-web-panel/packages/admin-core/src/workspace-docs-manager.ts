import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import type {
  WorkspaceDiscoverySource,
  WorkspaceDocBuiltinTemplate,
  WorkspaceDocDetail,
  WorkspaceDocFileContent,
  WorkspaceDocFileName,
  WorkspaceDocFileSummary,
  WorkspaceDocOverview,
  WorkspaceDocSaveInput,
  WorkspaceDocTranslateInput,
  WorkspaceDocTranslateResult,
  WorkspaceSummary,
} from '@openclaw-web-panel/admin-contract';
import { expandHomePath } from './config-path.js';
import { ConfigStore } from './config-store.js';
import { ModelManager } from './model-manager.js';
import { isPlainObject, normalizeAgentId } from './shared.js';

type MutableConfig = Record<string, unknown> & {
  agents?: {
    list?: Array<Record<string, unknown>>;
    defaults?: {
      workspace?: string;
    };
  };
};

type WorkspaceSetupState = {
  setupCompletedAt?: unknown;
  onboardingCompletedAt?: unknown;
};

type WorkspaceRecord = {
  workspacePath: string;
  displayName: string;
  sources: Set<WorkspaceDiscoverySource>;
  agentIds: Set<string>;
  exists: boolean;
  bootstrapPresent: boolean;
  setupCompleted: boolean;
  files: WorkspaceDocFileSummary[];
};

const MANAGED_WORKSPACE_FILES: WorkspaceDocFileName[] = [
  'AGENTS.md',
  'SOUL.md',
  'TOOLS.md',
  'IDENTITY.md',
  'USER.md',
  'HEARTBEAT.md',
  'BOOTSTRAP.md',
];

const BUILTIN_TEMPLATE_DIR_NAME = 'workspace-doc-templates';

function resolveWorkspacePath(workspacePath: string): string {
  const trimmed = typeof workspacePath === 'string' ? workspacePath.trim() : '';
  if (!trimmed) {
    throw new Error('缺少工作空间路径（workspacePath）');
  }
  return path.resolve(expandHomePath(trimmed));
}

function normalizeDisplayName(workspacePath: string): string {
  const baseName = path.basename(workspacePath);
  return baseName || workspacePath;
}

function listAgentEntries(config: MutableConfig): Record<string, unknown>[] {
  const list = config.agents?.list;
  if (!Array.isArray(list)) {
    return [];
  }
  return list.filter((entry) => isPlainObject(entry) && entry.id);
}

function resolveDefaultAgentId(config: MutableConfig): string {
  const entries = listAgentEntries(config);
  if (entries.length === 0) {
    return 'main';
  }
  const markedDefault = entries.find((entry) => Boolean(entry.default));
  return normalizeAgentId(markedDefault?.id || entries[0]?.id || 'main');
}

function resolveDefaultWorkspace(config: MutableConfig): string {
  const defaults = isPlainObject(config.agents) ? config.agents.defaults : undefined;
  return typeof defaults?.workspace === 'string' ? defaults.workspace.trim() : '';
}

function readWorkspaceSetupCompleted(workspacePath: string): boolean {
  const statePath = path.join(workspacePath, '.openclaw', 'workspace-state.json');
  if (!fs.existsSync(statePath)) {
    return false;
  }

  try {
    const parsed = JSON.parse(fs.readFileSync(statePath, 'utf8')) as WorkspaceSetupState;
    const setupCompletedAt =
      typeof parsed.setupCompletedAt === 'string'
        ? parsed.setupCompletedAt.trim()
        : typeof parsed.onboardingCompletedAt === 'string'
          ? parsed.onboardingCompletedAt.trim()
          : '';
    return Boolean(setupCompletedAt);
  } catch {
    return false;
  }
}

function buildFileSummary(workspacePath: string, fileName: WorkspaceDocFileName): WorkspaceDocFileSummary {
  const filePath = path.join(workspacePath, fileName);
  if (!fs.existsSync(filePath)) {
    return {
      name: fileName,
      path: filePath,
      exists: false,
    };
  }

  const stat = fs.statSync(filePath);
  return {
    name: fileName,
    path: filePath,
    exists: stat.isFile(),
    size: stat.isFile() ? stat.size : undefined,
    updatedAt: stat.isFile() ? stat.mtime.toISOString() : undefined,
  };
}

function buildWorkspaceRecord(workspacePath: string): WorkspaceRecord {
  const exists = fs.existsSync(workspacePath) && fs.statSync(workspacePath).isDirectory();
  const files = MANAGED_WORKSPACE_FILES.map((fileName) => buildFileSummary(workspacePath, fileName));
  const bootstrapPresent = files.some((file) => file.name === 'BOOTSTRAP.md' && file.exists);

  return {
    workspacePath,
    displayName: normalizeDisplayName(workspacePath),
    sources: new Set<WorkspaceDiscoverySource>(),
    agentIds: new Set<string>(),
    exists,
    bootstrapPresent,
    setupCompleted: exists ? readWorkspaceSetupCompleted(workspacePath) : false,
    files,
  };
}

function toWorkspaceSummary(record: WorkspaceRecord): WorkspaceSummary {
  return {
    workspacePath: record.workspacePath,
    displayName: record.displayName,
    sources: Array.from(record.sources.values()).sort(),
    agentIds: Array.from(record.agentIds.values()).sort(),
    exists: record.exists,
    bootstrapPresent: record.bootstrapPresent,
    setupCompleted: record.setupCompleted,
    fileCount: record.files.filter((file) => file.exists).length,
    files: record.files,
  };
}

function normalizeFileName(fileName: string): WorkspaceDocFileName {
  const matched = MANAGED_WORKSPACE_FILES.find((item) => item === fileName);
  if (!matched) {
    throw new Error(`不支持的工作空间文件：${fileName}`);
  }
  return matched;
}

export class WorkspaceDocsManager {
  private readonly modelManager: ModelManager;

  private readonly homedir: () => string;

  private readonly builtinContentDir: string;

  constructor(
    private readonly store = new ConfigStore(),
    homedirOrModelManager: (() => string) | ModelManager = () => os.homedir(),
    maybeModelManager?: ModelManager,
    builtinContentDirInput?: string,
  ) {
    if (typeof homedirOrModelManager === 'function') {
      this.homedir = homedirOrModelManager;
      this.modelManager = maybeModelManager || new ModelManager(store);
    } else {
      this.homedir = () => os.homedir();
      this.modelManager = homedirOrModelManager;
    }
    this.builtinContentDir = builtinContentDirInput ? path.resolve(builtinContentDirInput) : '';
  }

  listState(): WorkspaceDocOverview {
    const config = this.store.readParsed<MutableConfig>();
    const workspaceMap = new Map<string, WorkspaceRecord>();
    const touchWorkspace = (rawWorkspace: string, source: WorkspaceDiscoverySource, agentId?: string) => {
      const trimmed = typeof rawWorkspace === 'string' ? rawWorkspace.trim() : '';
      if (!trimmed) {
        return;
      }

      const workspacePath = resolveWorkspacePath(trimmed);
      const existing = workspaceMap.get(workspacePath) || buildWorkspaceRecord(workspacePath);
      existing.sources.add(source);
      if (agentId) {
        existing.agentIds.add(agentId);
      }
      workspaceMap.set(workspacePath, existing);
    };

    const defaultWorkspace = resolveDefaultWorkspace(config);
    const defaultAgentId = resolveDefaultAgentId(config);
    if (defaultWorkspace) {
      touchWorkspace(defaultWorkspace, 'config-default', defaultAgentId);
    }

    for (const entry of listAgentEntries(config)) {
      const explicitWorkspace = typeof entry.workspace === 'string' ? entry.workspace.trim() : '';
      if (!explicitWorkspace) {
        continue;
      }
      touchWorkspace(explicitWorkspace, 'config-agent', normalizeAgentId(entry.id));
    }

    const openclawRoot = path.join(this.homedir(), '.openclaw');
    if (fs.existsSync(openclawRoot) && fs.statSync(openclawRoot).isDirectory()) {
      for (const entry of fs.readdirSync(openclawRoot, { withFileTypes: true })) {
        if (!entry.isDirectory()) {
          continue;
        }

        if (!/^workspace(?:-.+)?$/i.test(entry.name) && !/^ws-.+$/i.test(entry.name)) {
          continue;
        }

        const candidatePath = path.join(openclawRoot, entry.name);
        const hasManagedFile = MANAGED_WORKSPACE_FILES.some((fileName) =>
          fs.existsSync(path.join(candidatePath, fileName)),
        );
        if (!hasManagedFile) {
          continue;
        }
        touchWorkspace(candidatePath, 'home-scan');
      }
    }

    return {
      rootHint: openclawRoot,
      workspaces: Array.from(workspaceMap.values())
        .map((record) => toWorkspaceSummary(record))
        .sort((left, right) => left.workspacePath.localeCompare(right.workspacePath)),
    };
  }

  getWorkspace(workspacePathInput: string): WorkspaceDocDetail {
    const workspacePath = resolveWorkspacePath(workspacePathInput);
    const overview = this.listState();
    const existing = overview.workspaces.find((item) => item.workspacePath === workspacePath);
    const summary = existing || toWorkspaceSummary(buildWorkspaceRecord(workspacePath));

    const files: WorkspaceDocFileContent[] = summary.files.map((file) => ({
      ...file,
      content: file.exists ? fs.readFileSync(file.path, 'utf8').replace(/\r\n/g, '\n') : '',
    }));

    return {
      workspace: summary,
      files,
    };
  }

  saveWorkspaceFile(input: WorkspaceDocSaveInput): WorkspaceDocDetail {
    const workspacePath = resolveWorkspacePath(input.workspacePath);
    const fileName = normalizeFileName(input.fileName);
    const filePath = path.join(workspacePath, fileName);
    const normalizedFilePath = path.resolve(filePath);

    if (path.dirname(normalizedFilePath) !== workspacePath) {
      throw new Error('工作空间文件路径无效');
    }

    fs.mkdirSync(workspacePath, { recursive: true });
    const content = String(input.content ?? '').replace(/\r\n/g, '\n');
    fs.writeFileSync(normalizedFilePath, content, 'utf8');
    return this.getWorkspace(workspacePath);
  }

  getBuiltinTemplate(fileNameInput: string): WorkspaceDocBuiltinTemplate {
    const fileName = normalizeFileName(fileNameInput);
    if (!this.builtinContentDir) {
      throw new Error('未配置工作空间内置中文模板目录');
    }

    const templatesRoot = path.resolve(this.builtinContentDir, BUILTIN_TEMPLATE_DIR_NAME);
    const sourcePath = path.resolve(templatesRoot, fileName);
    if (path.dirname(sourcePath) !== templatesRoot) {
      throw new Error('内置模板路径无效');
    }
    if (!fs.existsSync(sourcePath) || !fs.statSync(sourcePath).isFile()) {
      throw new Error(`未找到内置中文模板：${fileName}`);
    }

    const stat = fs.statSync(sourcePath);
    return {
      fileName,
      content: fs.readFileSync(sourcePath, 'utf8').replace(/\r\n/g, '\n'),
      sourcePath,
      updatedAt: stat.mtime.toISOString(),
    };
  }

  async translateWorkspaceFile(input: WorkspaceDocTranslateInput): Promise<WorkspaceDocTranslateResult> {
    const workspacePath = resolveWorkspacePath(input.workspacePath);
    const fileName = normalizeFileName(input.fileName);
    const content = String(input.content ?? '').replace(/\r\n/g, '\n');

    if (!fs.existsSync(workspacePath) || !fs.statSync(workspacePath).isDirectory()) {
      throw new Error(`工作空间不存在：${workspacePath}`);
    }

    const translated = await this.modelManager.translateToChinese(content, fileName);
    return {
      fileName,
      content: translated.content,
      model: translated.model,
      message: `已通过 ${translated.model} 转换为中文`,
    };
  }
}
