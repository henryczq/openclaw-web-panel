export type ChannelPluginSettingsMenuKey = 'channels' | 'config';

export interface ChannelPluginSettingsTarget {
  menuKey: ChannelPluginSettingsMenuKey;
  tabKey: string;
  label: string;
}

export interface ChannelPluginDefinition {
  id: string;
  order: number;
  name: string;
  packageName: string;
  packageAliases: string[];
  installUrl: string;
  adminUrl?: string;
  installSourceType?: string;
  sourceDir?: string;
  isEnterprise: boolean;
  description?: string;
  channelKeys: string[];
  pluginIds: string[];
  settingsTarget?: ChannelPluginSettingsTarget;
  detailDocId?: string;
  summary?: string;
  tags: string[];
}

export interface ChannelPluginDetailField {
  key: string;
  label: string;
  description: string;
}

export interface ChannelPluginDetailDefinition {
  id: string;
  name: string;
  intro: string;
  features: string[];
  configKeys: string[];
  fields: ChannelPluginDetailField[];
  usageNotes: string[];
}

export interface ChannelPluginExampleDefinition {
  displayName: string;
  spokenAliases: string[];
  summary: string;
  queryCommands: string[];
  setCommands: string[];
  accountCommands: string[];
  unsetCommands: string[];
  notes: string[];
}

export interface ChannelCommandSet {
  installCommand: string;
  updateCommand: string;
  uninstallCommand: string;
}

export interface ChannelPluginMatchRecord {
  pluginId?: string;
  id?: string;
  name?: string;
  packageName?: string;
  enabled?: boolean;
  installed?: boolean;
  status?: string;
  version?: string;
  source?: string;
  installSpec?: string;
  installSource?: string;
  installPath?: string;
  origin?: string;
  channelIds?: string[];
}

export interface ChannelPluginMatchCandidate<TRecord extends ChannelPluginMatchRecord = ChannelPluginMatchRecord> {
  record: TRecord;
  score: number;
  matchesPackage: boolean;
}

export function isObject(value: unknown): value is Record<string, unknown>;
export function uniqueStrings(values: unknown[]): string[];

export function getChannelPluginRegistryPath(): string;
export function getChannelExamplesPath(): string;
export function getChannelPluginDetailPath(detailId: string): string;
export function getChannelPluginRegistry(): ChannelPluginDefinition[];
export function getChannelPluginDetail(detailId: string): ChannelPluginDetailDefinition;
export function getChannelPluginExamples(): Record<string, ChannelPluginExampleDefinition>;
export function getChannelAliasMap(): Map<string, string[]>;
export function resolveChannelEntry(rawChannel: unknown): ChannelPluginDefinition;
export function getChannelEntryExample(entry: { id?: string; detailDocId?: string }): ChannelPluginExampleDefinition;
export function getChannelEntryDetail(entry: { id?: string; detailDocId?: string }): ChannelPluginDetailDefinition;
export function primaryChannelKey(entry: { id?: string; channelKeys?: string[] }): string;
export function primaryPluginId(entry: { id?: string; pluginIds?: string[] }): string;
export function getChannelDisplayName(entry: ChannelPluginDefinition): string;
export function getChannelSummary(entry: ChannelPluginDefinition): string;
export function getChannelConfigKeys(entry: ChannelPluginDefinition): string[];
export function getChannelCommandSet(entry: ChannelPluginDefinition): ChannelCommandSet;
export function matchChannelPluginRecords<TRecord extends ChannelPluginMatchRecord>(
  entry: ChannelPluginDefinition,
  records: TRecord[],
): ChannelPluginMatchCandidate<TRecord>[];
export function resolveMatchedChannelEnabled<TRecord extends ChannelPluginMatchRecord>(
  matches: ChannelPluginMatchCandidate<TRecord>[],
): boolean;
export function resolveMatchedChannelState<TRecord extends ChannelPluginMatchRecord>(
  matches: ChannelPluginMatchCandidate<TRecord>[],
): string;
export function resolveMatchedChannelVersion<TRecord extends ChannelPluginMatchRecord>(
  matches: ChannelPluginMatchCandidate<TRecord>[],
): string | undefined;
