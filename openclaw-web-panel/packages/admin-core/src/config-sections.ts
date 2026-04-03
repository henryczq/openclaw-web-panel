import JSON5 from 'json5';
import type { ConfigSectionId, ConfigSectionSnapshot } from '@openclaw-web-panel/admin-contract';
import { ConfigStore } from './config-store.js';
import { isPlainObject } from './shared.js';

type MutableConfig = Record<string, unknown>;

const SECTION_META: Record<ConfigSectionId, { title: string; description: string }> = {
  all: {
    title: '全部配置',
    description: '直接查看和编辑当前环境的完整 openclaw.json。',
  },
  channels: {
    title: '渠道配置',
    description: '仅展示 channels 片段，适合集中调整各渠道开关、账号和默认项。',
  },
  ai: {
    title: 'AI 配置',
    description: '仅展示 AI 相关片段，包括 models 和 agents.defaults 下的模型路由。',
  },
  agents: {
    title: '代理配置（agents）',
    description: '仅展示 agents 片段，适合维护代理列表、工作空间、默认代理和运行策略。',
  },
  plugins: {
    title: '插件配置（plugins）',
    description: '仅展示 plugins 片段，便于检查启用列表、来源和安装信息。',
  },
};

function normalizeSectionValue(config: MutableConfig, sectionId: ConfigSectionId): unknown {
  switch (sectionId) {
    case 'all':
      return config;
    case 'channels':
      return isPlainObject(config.channels) ? config.channels : {};
    case 'ai': {
      const agents = isPlainObject(config.agents) ? config.agents : {};
      const defaults = isPlainObject(agents.defaults) ? agents.defaults : {};
      return {
        models: isPlainObject(config.models) ? config.models : {},
        agents: {
          defaults: {
            model: isPlainObject(defaults.model) ? defaults.model : {},
            models: isPlainObject(defaults.models) ? defaults.models : {},
          },
        },
      };
    }
    case 'agents':
      return isPlainObject(config.agents) ? config.agents : {};
    case 'plugins':
      return isPlainObject(config.plugins) ? config.plugins : {};
    default:
      return {};
  }
}

function stringifySection(value: unknown): string {
  return `${JSON.stringify(value, null, 2)}\n`;
}

function assertObject(value: unknown, sectionId: ConfigSectionId): MutableConfig {
  if (!isPlainObject(value)) {
    throw new Error(`配置片段 "${sectionId}" 必须是 JSON 对象`);
  }

  return { ...value };
}

function deleteIfEmpty(container: MutableConfig, key: string): void {
  if (!isPlainObject(container[key]) || Object.keys(container[key] as MutableConfig).length > 0) {
    return;
  }

  delete container[key];
}

export class ConfigSectionManager {
  constructor(private readonly store = new ConfigStore()) {}

  listSections(): ConfigSectionSnapshot[] {
    return (Object.keys(SECTION_META) as ConfigSectionId[]).map((sectionId) => this.getSection(sectionId));
  }

  getSection(sectionId: ConfigSectionId): ConfigSectionSnapshot {
    const snapshot = this.store.getSnapshot();
    const meta = SECTION_META[sectionId];
    const config = isPlainObject(snapshot.parsed) ? { ...snapshot.parsed } : {};
    const parsed = normalizeSectionValue(config, sectionId);

    return {
      id: sectionId,
      title: meta.title,
      description: meta.description,
      path: snapshot.path,
      raw: sectionId === 'all' ? snapshot.raw : stringifySection(parsed),
      parsed,
      updatedAt: snapshot.updatedAt,
    };
  }

  saveSection(sectionId: ConfigSectionId, raw: string): ConfigSectionSnapshot {
    if (sectionId === 'all') {
      this.store.saveRaw(raw);
      return this.getSection(sectionId);
    }

    const parsedSection = assertObject(JSON5.parse(raw), sectionId);
    const config = this.store.readParsed<MutableConfig>();

    switch (sectionId) {
      case 'channels':
        config.channels = parsedSection;
        deleteIfEmpty(config, 'channels');
        break;
      case 'agents':
        config.agents = parsedSection;
        deleteIfEmpty(config, 'agents');
        break;
      case 'plugins':
        config.plugins = parsedSection;
        deleteIfEmpty(config, 'plugins');
        break;
      case 'ai': {
        if (Object.prototype.hasOwnProperty.call(parsedSection, 'models')) {
          const nextModels = parsedSection.models;
          if (isPlainObject(nextModels) && Object.keys(nextModels).length > 0) {
            config.models = nextModels;
          } else {
            delete config.models;
          }
        } else {
          delete config.models;
        }

        const currentAgents = isPlainObject(config.agents) ? { ...config.agents } : {};
        const currentDefaults = isPlainObject(currentAgents.defaults) ? { ...currentAgents.defaults } : {};
        const nextAgents = isPlainObject(parsedSection.agents) ? parsedSection.agents : {};
        const nextDefaults = isPlainObject(nextAgents.defaults) ? nextAgents.defaults : {};

        if (Object.prototype.hasOwnProperty.call(nextDefaults, 'model')) {
          const model = nextDefaults.model;
          if (isPlainObject(model) && Object.keys(model).length > 0) {
            currentDefaults.model = model;
          } else {
            delete currentDefaults.model;
          }
        } else {
          delete currentDefaults.model;
        }

        if (Object.prototype.hasOwnProperty.call(nextDefaults, 'models')) {
          const models = nextDefaults.models;
          if (isPlainObject(models) && Object.keys(models).length > 0) {
            currentDefaults.models = models;
          } else {
            delete currentDefaults.models;
          }
        } else {
          delete currentDefaults.models;
        }

        if (Object.keys(currentDefaults).length > 0) {
          currentAgents.defaults = currentDefaults;
        } else {
          delete currentAgents.defaults;
        }

        if (Object.keys(currentAgents).length > 0) {
          config.agents = currentAgents;
        } else {
          delete config.agents;
        }
        break;
      }
      default:
        throw new Error(`不支持的配置片段：${sectionId}`);
    }

    this.store.saveParsed(config);
    return this.getSection(sectionId);
  }
}
