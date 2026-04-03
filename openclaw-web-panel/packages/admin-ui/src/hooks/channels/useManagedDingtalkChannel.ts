import { useCallback } from 'react';
import { useAdminClient } from '../../app/AdminClientContext.js';
import { useAsyncData } from '../useAsyncData.js';

export function useManagedDingtalkChannel() {
  const client = useAdminClient();
  const query = useAsyncData(() => client.getManagedDingtalkChannel());

  const refresh = useCallback(async () => {
    await query.reload();
  }, [query]);

  return {
    ...query,
    refresh,
    channel: query.data?.channel || null,
    defaultAccountId: query.data?.defaultAccountId || 'default',
    accounts: query.data?.accounts || [],
  };
}
