import { createContext, useContext } from 'react';
import type { AdminClient } from '@openclaw-web-panel/admin-client';

const AdminClientContext = createContext<AdminClient | null>(null);

export function AdminClientProvider({
  client,
  children,
}: {
  client: AdminClient;
  children: React.ReactNode;
}) {
  return (
    <AdminClientContext.Provider value={client}>
      {children}
    </AdminClientContext.Provider>
  );
}

export function useAdminClient(): AdminClient {
  const client = useContext(AdminClientContext);
  if (!client) {
    throw new Error('AdminClientProvider is missing');
  }

  return client;
}
