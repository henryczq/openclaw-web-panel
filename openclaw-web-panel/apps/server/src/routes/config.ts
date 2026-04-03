import { Router } from 'express';
import type { ConfigSectionManager, ConfigStore } from '@openclaw-web-panel/admin-core';
import type { ConfigSectionId } from '@openclaw-web-panel/admin-contract';
import { asyncHandler, ok } from '../http.js';
import { createLogger } from '../logger.js';

const logger = createLogger('ConfigRouter');
const CONFIG_SECTION_IDS = new Set<ConfigSectionId>(['all', 'channels', 'ai', 'agents', 'plugins']);

function parseSectionId(value: string): ConfigSectionId {
  if (CONFIG_SECTION_IDS.has(value as ConfigSectionId)) {
    return value as ConfigSectionId;
  }

  logger.warn({ section: value }, 'Invalid config section requested');
  throw new Error(`Unsupported config section: ${value}`);
}

export function createConfigRouter(store: ConfigStore, sectionManager: ConfigSectionManager): Router {
  const router = Router();

  router.get('/snapshot', (_req, res) => {
    logger.debug('Config snapshot requested');
    ok(res, store.getSnapshot());
  });

  router.get('/sections', (_req, res) => {
    logger.debug('Config sections list requested');
    ok(res, sectionManager.listSections());
  });

  router.get('/backups', (_req, res) => {
    logger.debug('Config backups list requested');
    ok(res, store.listBackups());
  });

  router.post('/raw', asyncHandler(async (req, res) => {
    const raw = typeof req.body?.raw === 'string' ? req.body.raw : '';
    logger.info({ size: raw.length }, 'Saving full config');
    store.createBackup();
    ok(res, store.saveRaw(raw), 'Config saved');
  }));

  router.post('/sections/:sectionId', asyncHandler(async (req, res) => {
    const sectionId = parseSectionId(String(req.params.sectionId || ''));
    const raw = typeof req.body?.raw === 'string' ? req.body.raw : '';
    logger.info({ section: sectionId, size: raw.length }, 'Saving config section');
    store.createBackup();
    ok(res, sectionManager.saveSection(sectionId, raw), 'Config section saved');
  }));

  router.post('/restore', asyncHandler(async (req, res) => {
    const name = typeof req.body?.name === 'string' ? req.body.name.trim() : '';
    if (!name) {
      logger.warn('Restore backup requested without name');
      throw new Error('Backup name is required');
    }

    logger.info({ backup: name }, 'Restoring config from backup');
    ok(res, store.restoreBackup(name), 'Backup restored');
  }));

  return router;
}
