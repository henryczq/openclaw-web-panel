import { useCallback } from 'react';
import { useAdminClient } from '../../app/AdminClientContext.js';
import { useAsyncData } from '../useAsyncData.js';

export function useWechatMpChannel() {
  const client = useAdminClient();
  const query = useAsyncData(() => client.getWechatMpSettings());

  const refresh = useCallback(async () => {
    await query.reload();
  }, [query]);

  return {
    ...query,
    refresh,
    channel: query.data?.channel || null,
    accounts: query.data?.accounts || [],
    defaultAccountId: query.data?.defaultAccountId || 'default',
    defaultAccount: query.data?.accounts?.find((account) => account.isDefault) || null,
    namedAccounts: (query.data?.accounts || []).filter((account) => !account.isDefault),
  };
}
