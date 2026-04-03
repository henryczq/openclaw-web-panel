import { Router } from 'express';
import type { ManagedWecomManager } from '@openclaw-web-panel/admin-core';
import type { ManagedWecomChannelId } from '@openclaw-web-panel/admin-contract';
import { asyncHandler, ok } from '../http.js';

const CHANNEL_IDS = new Set<ManagedWecomChannelId>(['wecom', 'wecom-app', 'wecom-kf']);

function parseChannelId(input: string): ManagedWecomChannelId {
  if (CHANNEL_IDS.has(input as ManagedWecomChannelId)) {
    return input as ManagedWecomChannelId;
  }

  throw new Error(`Unsupported WeCom channel: ${input}`);
}

export function createWecomRouter(wecomManager: ManagedWecomManager): Router {
  const router = Router();

  router.get('/:channelId', asyncHandler(async (req, res) => {
    ok(res, wecomManager.getChannel(parseChannelId(String(req.params.channelId || ''))));
  }));

  router.post('/:channelId', asyncHandler(async (req, res) => {
    ok(
      res,
      wecomManager.saveChannel(parseChannelId(String(req.params.channelId || '')), req.body || {}),
      'WeCom channel saved',
    );
  }));

  router.delete('/:channelId', asyncHandler(async (req, res) => {
    ok(res, wecomManager.deleteChannel(parseChannelId(String(req.params.channelId || ''))), 'WeCom channel deleted');
  }));

  router.post('/:channelId/accounts/:accountId', asyncHandler(async (req, res) => {
    ok(
      res,
      wecomManager.saveAccount(
        parseChannelId(String(req.params.channelId || '')),
        String(req.params.accountId || ''),
        req.body || {},
      ),
      'WeCom account saved',
    );
  }));

  router.delete('/:channelId/accounts/:accountId', asyncHandler(async (req, res) => {
    ok(
      res,
      wecomManager.deleteAccount(
        parseChannelId(String(req.params.channelId || '')),
        String(req.params.accountId || ''),
      ),
      'WeCom account deleted',
    );
  }));

  router.post('/:channelId/accounts/:accountId/enabled', asyncHandler(async (req, res) => {
    ok(
      res,
      wecomManager.setAccountEnabled(
        parseChannelId(String(req.params.channelId || '')),
        String(req.params.accountId || ''),
        Boolean(req.body?.enabled),
      ),
      'WeCom account updated',
    );
  }));

  return router;
}
