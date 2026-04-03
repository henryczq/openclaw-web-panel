import { useCallback } from 'react';
import { useAdminClient } from '../../app/AdminClientContext.js';
import { useAsyncData } from '../useAsyncData.js';

export function useManagedQqChannel() {
  const client = useAdminClient();
  const query = useAsyncData(() => client.getManagedQqChannel());

  const refresh = useCallback(async () => {
    await query.reload();
  }, [query]);

  return {
    ...query,
    refresh,
    channel: query.data?.channel || null,
    accounts: query.data?.accounts || [],
    defaultAccount: query.data?.accounts?.find((account) => account.isDefault) || null,
    namedAccounts: (query.data?.accounts || []).filter((account) => !account.isDefault),
  };
}
