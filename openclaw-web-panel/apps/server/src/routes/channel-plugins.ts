import { Router } from 'express';
import type { ChannelPluginActionStreamEvent } from '@openclaw-web-panel/admin-contract';
import type { CachedStateService, ChannelPluginManager } from '@openclaw-web-panel/admin-core';
import { asyncHandler, badRequest, ok } from '../http.js';

export function createChannelPluginsRouter(
  channelPluginManager: ChannelPluginManager,
  channelPluginsStateService: CachedStateService<import('@openclaw-web-panel/admin-contract').ChannelPluginsState>,
): Router {
  const router = Router();

  router.get('/', asyncHandler(async (_req, res) => {
    ok(res, await channelPluginsStateService.getState().then((result) => ({
      ...result.data,
      cache: result.cache,
    })));
  }));

  router.post('/refresh', asyncHandler(async (_req, res) => {
    const result = await channelPluginsStateService.refreshNow(true);
    ok(res, {
      ...result.data,
      cache: result.cache,
    }, 'Channel plugins refreshed');
  }));

  router.post('/install', asyncHandler(async (req, res) => {
    const { packageName } = req.body as { packageName?: string };
    if (!packageName) {
      badRequest(res, '缺少 packageName 参数', {
        code: 'CHANNEL_PLUGIN_PACKAGE_REQUIRED',
        hints: ['请传入要安装的 npm 包名'],
        details: { field: 'packageName' },
      });
      return;
    }

    const result = await channelPluginManager.installPlugin(packageName);
    channelPluginsStateService.markStale();
    void channelPluginsStateService.refreshInBackground(true);
    ok(res, result);
  }));

  router.post('/:pluginId/enable', asyncHandler(async (req, res) => {
    const pluginId = String(req.params.pluginId || '');
    const result = await channelPluginManager.enablePlugin(pluginId);
    channelPluginsStateService.markStale();
    void channelPluginsStateService.refreshInBackground(true);
    ok(res, result);
  }));

  router.post('/:pluginId/disable', asyncHandler(async (req, res) => {
    const pluginId = String(req.params.pluginId || '');
    const result = await channelPluginManager.disablePlugin(pluginId);
    channelPluginsStateService.markStale();
    void channelPluginsStateService.refreshInBackground(true);
    ok(res, result);
  }));

  router.post('/:pluginId/uninstall', asyncHandler(async (req, res) => {
    const pluginId = String(req.params.pluginId || '');
    const result = await channelPluginManager.uninstallPlugin(pluginId);
    channelPluginsStateService.markStale();
    void channelPluginsStateService.refreshInBackground(true);
    ok(res, result);
  }));

  router.post('/:pluginId/cleanup', asyncHandler(async (req, res) => {
    const pluginId = String(req.params.pluginId || '');
    const result = await channelPluginManager.cleanupPlugin(pluginId);
    channelPluginsStateService.markStale();
    void channelPluginsStateService.refreshInBackground(true);
    ok(res, result);
  }));

  router.post('/:pluginId/update', asyncHandler(async (req, res) => {
    const pluginId = String(req.params.pluginId || '');
    const result = await channelPluginManager.updatePlugin(pluginId);
    channelPluginsStateService.markStale();
    void channelPluginsStateService.refreshInBackground(true);
    ok(res, result);
  }));

  router.post('/:pluginId/update/stream', async (req, res) => {
    const pluginId = String(req.params.pluginId || '');
    if (!pluginId) {
      badRequest(res, '缺少 pluginId 参数', {
        code: 'CHANNEL_PLUGIN_ID_REQUIRED',
        hints: ['请传入要更新的渠道插件 ID'],
        details: { field: 'pluginId' },
      });
      return;
    }

    const writeEvent = (event: ChannelPluginActionStreamEvent) => {
      res.write(`${JSON.stringify(event)}\n`);
    };

    res.status(200);
    res.setHeader('Content-Type', 'application/x-ndjson; charset=utf-8');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('Connection', 'keep-alive');
    res.setHeader('X-Accel-Buffering', 'no');
    res.flushHeaders?.();

    try {
      await channelPluginManager.streamUpdatePlugin(pluginId, writeEvent);
      channelPluginsStateService.markStale();
      void channelPluginsStateService.refreshInBackground(true);
    } catch (error) {
      writeEvent({
        type: 'error',
        message: error instanceof Error ? error.message : String(error),
        timestamp: new Date().toISOString(),
      });
    } finally {
      res.end();
    }
  });

  router.post('/:pluginId/check-update', asyncHandler(async (req, res) => {
    const pluginId = String(req.params.pluginId || '');
    const result = await channelPluginManager.checkUpdate(pluginId);
    ok(res, result);
  }));

  return router;
}
