import type { AiConfigSnapshot } from '@openclaw-web-panel/admin-contract';
import { ProviderQuickSetupCard } from '../../components/ai/ProviderQuickSetupCard.js';

export function ProviderQuickSetupTab({
  snapshot,
  onChanged,
}: {
  snapshot?: AiConfigSnapshot;
  onChanged: () => Promise<void>;
}) {
  return <ProviderQuickSetupCard snapshot={snapshot} onChanged={onChanged} />;
}
