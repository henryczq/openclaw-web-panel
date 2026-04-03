import fs from 'node:fs';
import path from 'node:path';
import JSON5 from 'json5';
import type { ConfigBackup, ConfigSnapshot } from '@openclaw-web-panel/admin-contract';
import { resolveCurrentConfigPath } from './config-path.js';

// 简单的日志函数（用于 admin-core 模块，避免对 pino 的强依赖）
function log(level: 'info' | 'error' | 'warn' | 'debug', message: string, data?: any) {
  const timestamp = new Date().toISOString();
  const prefix = `[${timestamp}] [ConfigStore] [${level.toUpperCase()}]`;
  if (data) {
    console.log(`${prefix} ${message}`, data);
  } else {
    console.log(`${prefix} ${message}`);
  }
}

function formatBackupStamp(date: Date): string {
  return date.toISOString().replace(/[:.]/g, '-');
}

export class ConfigStore {
  constructor(private readonly resolveConfigPath = resolveCurrentConfigPath) {}

  getConfigPath(): string {
    const configPath = this.resolveConfigPath();
    log('debug', 'Config path resolved', { path: configPath });
    return configPath;
  }

  ensureConfigDir(configPath = this.getConfigPath()): void {
    const dirPath = path.dirname(configPath);
    if (!fs.existsSync(dirPath)) {
      log('info', 'Creating config directory', { path: dirPath });
      fs.mkdirSync(dirPath, { recursive: true });
    }
  }

  readRaw(configPath = this.getConfigPath()): string {
    if (!fs.existsSync(configPath)) {
      log('debug', 'Config file does not exist', { path: configPath });
      return '';
    }

    try {
      const content = fs.readFileSync(configPath, 'utf-8');
      log('info', 'Config file read successfully', { path: configPath, size: content.length });
      return content;
    } catch (error) {
      log('error', 'Failed to read config file', { path: configPath, error });
      throw error;
    }
  }

  readParsed<T = Record<string, unknown>>(configPath = this.getConfigPath()): T {
    const raw = this.readRaw(configPath);
    if (!raw.trim()) {
      log('debug', 'Config file is empty, returning empty object');
      return {} as T;
    }

    try {
      const parsed = JSON5.parse(raw) as T;
      log('info', 'Config parsed successfully', { path: configPath });
      return parsed;
    } catch (error) {
      log('error', 'Failed to parse config', { path: configPath, error });
      throw error;
    }
  }

  getSnapshot(): ConfigSnapshot {
    const configPath = this.getConfigPath();
    const exists = fs.existsSync(configPath);
    const raw = exists ? this.readRaw(configPath) : '';
    let parsed: unknown = {};

    if (raw.trim()) {
      try {
        parsed = JSON5.parse(raw);
      } catch (error) {
        log('warn', 'Failed to parse config in snapshot', { path: configPath, error });
      }
    }

    const snapshot = {
      path: configPath,
      exists,
      raw,
      parsed,
      updatedAt: exists ? fs.statSync(configPath).mtime.toISOString() : undefined,
    };

    log('debug', 'Config snapshot created', { path: configPath, exists });
    return snapshot;
  }

  saveRaw(raw: string): ConfigSnapshot {
    try {
      JSON5.parse(raw);
      const configPath = this.getConfigPath();
      this.ensureConfigDir(configPath);
      fs.writeFileSync(configPath, raw, 'utf-8');
      log('info', 'Config saved successfully', { path: configPath, size: raw.length });
      return this.getSnapshot();
    } catch (error) {
      log('error', 'Failed to save config', { error });
      throw error;
    }
  }

  saveParsed(value: unknown): ConfigSnapshot {
    const raw = `${JSON.stringify(value, null, 2)}\n`;
    log('debug', 'Saving parsed config', { size: raw.length });
    return this.saveRaw(raw);
  }

  createBackup(): ConfigBackup | null {
    const configPath = this.getConfigPath();
    if (!fs.existsSync(configPath)) {
      log('warn', 'Cannot create backup - config file does not exist', { path: configPath });
      return null;
    }

    try {
      const stamp = formatBackupStamp(new Date());
      const backupPath = `${configPath}.${stamp}.backup`;
      fs.copyFileSync(configPath, backupPath);
      log('info', 'Backup created successfully', { backup: backupPath });
      return this.toBackupRecord(backupPath);
    } catch (error) {
      log('error', 'Failed to create backup', { error });
      throw error;
    }
  }

  listBackups(): ConfigBackup[] {
    const configPath = this.getConfigPath();
    const dirPath = path.dirname(configPath);
    const fileName = path.basename(configPath);

    if (!fs.existsSync(dirPath)) {
      log('debug', 'Config directory does not exist', { path: dirPath });
      return [];
    }

    try {
      const backups = fs.readdirSync(dirPath)
        .filter((entry) => entry.startsWith(`${fileName}.`) && entry.endsWith('.backup'))
        .map((entry) => this.toBackupRecord(path.join(dirPath, entry)))
        .sort((left, right) => right.createdAt.localeCompare(left.createdAt));
      
      log('info', 'Backups listed', { count: backups.length, path: dirPath });
      return backups;
    } catch (error) {
      log('error', 'Failed to list backups', { path: dirPath, error });
      throw error;
    }
  }

  restoreBackup(backupName: string): ConfigSnapshot {
    const configPath = this.getConfigPath();
    const dirPath = path.dirname(configPath);
    const backupPath = path.join(dirPath, backupName);
    
    if (!fs.existsSync(backupPath)) {
      log('error', 'Backup not found', { backup: backupName });
      throw new Error(`Backup not found: ${backupName}`);
    }

    try {
      this.ensureConfigDir(configPath);
      fs.copyFileSync(backupPath, configPath);
      log('info', 'Backup restored successfully', { backup: backupName, restored: configPath });
      return this.getSnapshot();
    } catch (error) {
      log('error', 'Failed to restore backup', { backup: backupName, error });
      throw error;
    }
  }

  private toBackupRecord(backupPath: string): ConfigBackup {
    const stat = fs.statSync(backupPath);
    return {
      name: path.basename(backupPath),
      path: backupPath,
      createdAt: stat.mtime.toISOString(),
      size: stat.size,
    };
  }
}
