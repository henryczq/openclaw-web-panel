export type AiProviderRow = {
  providerId: string;
  baseUrl: string;
  apiKey?: string;
  modelCount: number;
  models: string[];
  containsDefaultModel: boolean;
  isOnlyProvider: boolean;
};
