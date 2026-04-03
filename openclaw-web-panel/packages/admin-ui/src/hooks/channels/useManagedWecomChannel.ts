import { useCallback } from 'react';
import type { ManagedWecomChannelId } from '@openclaw-web-panel/admin-contract';
import { useAdminClient } from '../../app/AdminClientContext.js';
import { useAsyncData } from '../useAsyncData.js';

export function useManagedWecomChannel(channelId: ManagedWecomChannelId) {
  const client = useAdminClient();
  const query = useAsyncData(() => client.getManagedWecomChannel(channelId));

  const refresh = useCallback(async () => {
    await query.reload();
  }, [query]);

  return {
    ...query,
    refresh,
    channel: query.data?.channel || null,
    defaultAccountId: query.data?.defaultAccountId || 'default',
    accounts: query.data?.accounts || [],
    namedAccounts: (query.data?.accounts || []).filter((account) => !account.isDefault),
  };
}
