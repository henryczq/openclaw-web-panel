import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { ConfigStore } from './config-store.js';

const logger = {
  info: (_message: string) => undefined,
  debug: (_message: string) => undefined,
};

describe('ConfigStore', () => {
  let tempDir: string;
  let configPath: string;

  function createStore() {
    return new ConfigStore(() => configPath);
  }

  beforeEach(() => {
    tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'config-store-test-'));
    configPath = path.join(tempDir, 'config.json5');
    logger.info(`Created temp directory: ${tempDir}`);
  });

  afterEach(() => {
    if (fs.existsSync(tempDir)) {
      fs.rmSync(tempDir, { recursive: true, force: true });
      logger.info(`Cleaned up temp directory: ${tempDir}`);
    }
  });

  it('should read empty config file', () => {
    logger.debug('Testing read empty config');
    const store = createStore();
    const raw = store.readRaw(configPath);
    expect(raw).toBe('');
  });

  it('should create and read config directory', () => {
    logger.debug('Testing directory creation');
    const store = createStore();
    store.ensureConfigDir(configPath);
    expect(fs.existsSync(path.dirname(configPath))).toBe(true);
  });

  it('should save and read raw config', () => {
    logger.debug('Testing save and read raw config');
    const store = createStore();
    const testContent = '{ test: "value" }';
    store.saveRaw(testContent);
    const read = store.readRaw(configPath);
    expect(read).toBe(testContent);
    logger.info('Successfully saved and read raw config');
  });

  it('should save and read parsed config', () => {
    logger.debug('Testing save and read parsed config');
    const store = createStore();
    const testData = { channels: { feishu: { enabled: true } } };
    store.saveParsed(testData);
    const read = store.readParsed(configPath);
    expect(read).toEqual(testData);
    logger.info('Successfully saved and read parsed config');
  });

  it('should get config snapshot', () => {
    logger.debug('Testing config snapshot');
    const store = createStore();
    const testData = { test: 'snapshot' };
    store.saveParsed(testData);
    const snapshot = store.getSnapshot();
    expect(snapshot.exists).toBe(true);
    expect(snapshot.parsed).toEqual(testData);
    expect(snapshot.path).toBe(configPath);
  });

  it('should create backup', () => {
    logger.debug('Testing backup creation');
    const store = createStore();
    store.saveParsed({ backup: 'test' });
    const backup = store.createBackup();
    expect(backup).not.toBeNull();
    expect(backup?.name).toMatch(/config\.json5\.\d+-\d+-\d+T/);
    logger.info(`Created backup: ${backup?.name}`);
  });

  it('should list backups', () => {
    logger.debug('Testing backup listing');
    const store = createStore();
    store.saveParsed({ test: 'data' });
    store.createBackup();
    const backups = store.listBackups();
    expect(backups.length).toBeGreaterThan(0);
    logger.info(`Found ${backups.length} backups`);
  });

  it('should restore backup', () => {
    logger.debug('Testing backup restoration');
    const store = createStore();
    const originalData = { original: 'data' };
    store.saveParsed(originalData);
    const backup = store.createBackup();
    
    // Modify config
    store.saveParsed({ modified: 'data' });
    
    // Restore backup
    if (backup) {
      const restored = store.restoreBackup(backup.name);
      const data = store.readParsed(configPath);
      expect(data).toEqual(originalData);
      logger.info('Successfully restored from backup');
    }
  });

  it('should throw error for non-existent backup', () => {
    logger.debug('Testing error handling for non-existent backup');
    const store = createStore();
    expect(() => {
      store.restoreBackup('non-existent.backup');
    }).toThrow('Backup not found');
  });

  it('should handle JSON5 syntax', () => {
    logger.debug('Testing JSON5 syntax support');
    const store = createStore();
    const json5Content = `{
      // This is a comment
      key: 'value',
      number: 123,
    }`;
    store.saveRaw(json5Content);
    const parsed = store.readParsed(configPath);
    expect(parsed.key).toBe('value');
    expect(parsed.number).toBe(123);
    logger.info('JSON5 syntax handled correctly');
  });
});
