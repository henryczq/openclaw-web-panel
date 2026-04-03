import fs from 'node:fs';
import {
  EXAMPLES_PATH,
  getChannelPluginDetailPath as resolveChannelPluginDetailPath,
  REGISTRY_PATH,
} from '@openclaw/china-definitions';

function readJsonFile(filePath) {
  return JSON.parse(fs.readFileSync(filePath, 'utf8'));
}

function asString(value) {
  return typeof value === 'string' ? value.trim() : '';
}

function asStringArray(value) {
  if (!Array.isArray(value)) {
    return [];
  }

  return value
    .map((item) => asString(item))
    .filter(Boolean);
}

export function uniqueStrings(values) {
  const seen = new Set();
  const result = [];

  for (const raw of values) {
    if (typeof raw !== 'string') {
      continue;
    }

    const trimmed = raw.trim();
    if (!trimmed || seen.has(trimmed)) {
      continue;
    }

    seen.add(trimmed);
    result.push(trimmed);
  }

  return result;
}

function getPackageTail(value) {
  if (!value) {
    return '';
  }

  const trimmed = value.trim().replace(/\\/g, '/');
  const parts = trimmed.split('/');
  return parts[parts.length - 1] || trimmed;
}

function parseSettingsTarget(value) {
  if (!isObject(value)) {
    return undefined;
  }

  const menuKey = asString(value.menuKey);
  const tabKey = asString(value.tabKey);
  const label = asString(value.label);
  if (!tabKey || !label) {
    return undefined;
  }

  if (menuKey !== 'channels' && menuKey !== 'config') {
    return undefined;
  }

  return {
    menuKey,
    tabKey,
    label,
  };
}

function parseRegistryItem(value, index) {
  if (!isObject(value)) {
    throw new Error(`Invalid channel plugin registry item at index ${index}`);
  }

  const packageName = asString(value.packageName);
  const pluginIds = uniqueStrings([
    ...asStringArray(value.pluginIds),
    asString(value.id),
    ...asStringArray(value.channelKeys),
    getPackageTail(packageName),
  ]);

  return {
    id: asString(value.id) || `plugin-${index + 1}`,
    order: Number.isFinite(value.order) ? Number(value.order) : index + 1,
    name: asString(value.name) || packageName || `Plugin ${index + 1}`,
    packageName,
    packageAliases: uniqueStrings(asStringArray(value.packageAliases)),
    installUrl: asString(value.installUrl),
    adminUrl: asString(value.adminUrl) || undefined,
    installSourceType: asString(value.installSourceType) || undefined,
    sourceDir: asString(value.sourceDir) || undefined,
    isEnterprise: value.isEnterprise === true,
    description: asString(value.description) || undefined,
    channelKeys: uniqueStrings(asStringArray(value.channelKeys)),
    pluginIds,
    settingsTarget: parseSettingsTarget(value.settingsTarget),
    detailDocId: asString(value.detailDocId) || undefined,
    summary: asString(value.summary) || undefined,
    tags: uniqueStrings(asStringArray(value.tags)),
  };
}

function parseDetailField(value, index) {
  if (!isObject(value)) {
    throw new Error(`Invalid channel plugin detail field at index ${index}`);
  }

  return {
    key: asString(value.key) || `field-${index + 1}`,
    label: asString(value.label) || asString(value.key) || `Field ${index + 1}`,
    description: asString(value.description),
  };
}

function parseDetail(value, detailId) {
  if (!isObject(value)) {
    throw new Error(`Invalid channel plugin detail document: ${detailId}`);
  }

  return {
    id: asString(value.id) || detailId,
    name: asString(value.name) || detailId,
    intro: asString(value.intro),
    features: asStringArray(value.features),
    configKeys: asStringArray(value.configKeys),
    fields: Array.isArray(value.fields) ? value.fields.map(parseDetailField) : [],
    usageNotes: asStringArray(value.usageNotes),
  };
}

function parseExample(value) {
  if (!isObject(value)) {
    return {
      displayName: '',
      spokenAliases: [],
      summary: '',
      queryCommands: [],
      setCommands: [],
      accountCommands: [],
      unsetCommands: [],
      notes: [],
    };
  }

  return {
    displayName: asString(value.displayName),
    spokenAliases: asStringArray(value.spokenAliases),
    summary: asString(value.summary),
    queryCommands: asStringArray(value.queryCommands),
    setCommands: asStringArray(value.setCommands),
    accountCommands: asStringArray(value.accountCommands),
    unsetCommands: asStringArray(value.unsetCommands),
    notes: asStringArray(value.notes),
  };
}

export function isObject(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

let registryCache = null;
let examplesCache = null;
const detailCache = new Map();
let aliasMapCache = null;

export function getChannelPluginRegistryPath() {
  return REGISTRY_PATH;
}

export function getChannelExamplesPath() {
  return EXAMPLES_PATH;
}

export function getChannelPluginDetailPath(detailId) {
  return resolveChannelPluginDetailPath(detailId);
}

export function getChannelPluginRegistry() {
  if (registryCache) {
    return registryCache;
  }

  if (!fs.existsSync(REGISTRY_PATH)) {
    throw new Error(`Channel plugin registry not found: ${REGISTRY_PATH}`);
  }

  const payload = readJsonFile(REGISTRY_PATH);
  if (!Array.isArray(payload)) {
    throw new Error(`Channel plugin registry must be an array: ${REGISTRY_PATH}`);
  }

  registryCache = payload
    .map((item, index) => parseRegistryItem(item, index))
    .sort((left, right) => left.order - right.order);

  return registryCache;
}

export function getChannelPluginDetail(detailId) {
  const normalizedId = asString(detailId);
  if (!normalizedId) {
    throw new Error('Channel plugin detail id is required');
  }

  if (detailCache.has(normalizedId)) {
    return detailCache.get(normalizedId);
  }

  const detailPath = getChannelPluginDetailPath(normalizedId);
  if (!fs.existsSync(detailPath)) {
    throw new Error(`Channel plugin detail not found: ${detailPath}`);
  }

  const detail = parseDetail(readJsonFile(detailPath), normalizedId);
  detailCache.set(normalizedId, detail);
  return detail;
}

export function getChannelPluginExamples() {
  if (examplesCache) {
    return examplesCache;
  }

  if (!fs.existsSync(EXAMPLES_PATH)) {
    throw new Error(`Channel examples not found: ${EXAMPLES_PATH}`);
  }

  const payload = readJsonFile(EXAMPLES_PATH);
  if (!isObject(payload)) {
    throw new Error(`Channel examples must be an object: ${EXAMPLES_PATH}`);
  }

  const next = {};
  for (const [channelId, value] of Object.entries(payload)) {
    next[channelId] = parseExample(value);
  }

  examplesCache = next;
  return examplesCache;
}

function normalizeAlias(value) {
  return String(value ?? '')
    .trim()
    .toLowerCase()
    .replace(/[ _\-/]/g, '');
}

function normalizeToken(value) {
  return String(value ?? '')
    .trim()
    .toLowerCase()
    .replace(/\\/g, '/');
}

export function getChannelAliasMap() {
  if (aliasMapCache) {
    return aliasMapCache;
  }

  const aliasMap = new Map();
  const registry = getChannelPluginRegistry();
  const examples = getChannelPluginExamples();

  for (const entry of registry) {
    const example = examples[entry.id] || {};
    const detail = getChannelEntryDetail(entry);
    const aliases = uniqueStrings([
      entry.id,
      ...(entry.channelKeys || []),
      entry.packageName,
      ...(entry.packageAliases || []),
      ...(entry.pluginIds || []),
      example.displayName,
      ...(example.spokenAliases || []),
      detail.name,
    ]);

    for (const alias of aliases) {
      const normalized = normalizeAlias(alias);
      if (!normalized) {
        continue;
      }

      const current = aliasMap.get(normalized) || [];
      if (!current.includes(entry.id)) {
        current.push(entry.id);
        aliasMap.set(normalized, current);
      }
    }
  }

  aliasMapCache = aliasMap;
  return aliasMapCache;
}

export function resolveChannelEntry(rawChannel) {
  const raw = asString(rawChannel);
  if (!raw) {
    throw new Error('Missing channel name. Use `list` first to see supported channels.');
  }

  const registry = getChannelPluginRegistry();
  const direct = registry.find((entry) => entry.id === raw);
  if (direct) {
    return direct;
  }

  const normalized = normalizeAlias(raw);
  const matches = getChannelAliasMap().get(normalized) || [];
  if (matches.length === 0) {
    throw new Error(`Unknown channel: ${raw}`);
  }

  if (matches.length > 1) {
    const examples = getChannelPluginExamples();
    const displayNames = matches
      .map((channelId) => examples[channelId]?.displayName || channelId)
      .join(' / ');
    throw new Error(`Channel name is ambiguous: ${raw}. Please choose one of: ${displayNames}`);
  }

  const resolved = registry.find((entry) => entry.id === matches[0]);
  if (!resolved) {
    throw new Error(`Channel registry entry not found: ${matches[0]}`);
  }

  return resolved;
}

export function getChannelEntryExample(entry) {
  const entryId = asString(entry?.id);
  return getChannelPluginExamples()[entryId] || parseExample({});
}

export function getChannelEntryDetail(entry) {
  const detailId = asString(entry?.detailDocId) || asString(entry?.id);
  if (!detailId) {
    return parseDetail({}, 'unknown');
  }

  try {
    return getChannelPluginDetail(detailId);
  } catch {
    return {
      id: detailId,
      name: detailId,
      intro: '',
      features: [],
      configKeys: [],
      fields: [],
      usageNotes: [],
    };
  }
}

export function primaryChannelKey(entry) {
  return entry?.channelKeys?.[0] || entry?.id || '';
}

export function primaryPluginId(entry) {
  return entry?.pluginIds?.[0] || entry?.id || '';
}

export function getChannelDisplayName(entry) {
  const example = getChannelEntryExample(entry);
  const detail = getChannelEntryDetail(entry);
  return example.displayName || detail.name || asString(entry?.name) || asString(entry?.id);
}

export function getChannelSummary(entry) {
  const example = getChannelEntryExample(entry);
  const detail = getChannelEntryDetail(entry);
  return example.summary || detail.intro || asString(entry?.summary);
}

export function getChannelConfigKeys(entry) {
  const detail = getChannelEntryDetail(entry);
  const configKeys = uniqueStrings(detail.configKeys || []);
  if (configKeys.length > 0) {
    return configKeys;
  }

  const channelKey = primaryChannelKey(entry);
  return channelKey ? [`channels.${channelKey}`] : [];
}

export function getChannelCommandSet(entry) {
  const packageName = asString(entry?.packageName);
  const pluginId = primaryPluginId(entry);
  return {
    installCommand: packageName ? `openclaw plugins install ${packageName}` : '',
    updateCommand: pluginId ? `openclaw plugins update ${pluginId}` : '',
    uninstallCommand: pluginId ? `openclaw plugins uninstall ${pluginId}` : '',
  };
}

function getPackageTokenTail(value) {
  const normalized = normalizeToken(value);
  if (!normalized) {
    return '';
  }

  const parts = normalized.split('/');
  return parts[parts.length - 1] || normalized;
}

function pushToken(target, value) {
  const normalized = normalizeToken(value);
  if (normalized) {
    target.add(normalized);
  }

  const tail = normalizeToken(getPackageTokenTail(value));
  if (tail) {
    target.add(tail);
  }
}

function collectDefinitionTokens(entry) {
  const tokens = new Set();
  pushToken(tokens, entry?.id);
  pushToken(tokens, entry?.packageName);

  for (const alias of entry?.packageAliases || []) {
    pushToken(tokens, alias);
  }
  for (const channelKey of entry?.channelKeys || []) {
    pushToken(tokens, channelKey);
  }
  for (const pluginId of entry?.pluginIds || []) {
    pushToken(tokens, pluginId);
  }

  return tokens;
}

function collectDefinitionPackageTokens(entry) {
  const tokens = new Set();
  pushToken(tokens, entry?.packageName);
  for (const alias of entry?.packageAliases || []) {
    pushToken(tokens, alias);
  }
  return tokens;
}

function getMatchRecordPluginId(record) {
  return asString(record?.pluginId) || asString(record?.id);
}

function getMatchRecordInstalled(record) {
  return record?.installed !== false;
}

function getMatchRecordEnabled(record) {
  return record?.enabled === true;
}

function getMatchRecordStatus(record) {
  return asString(record?.status) || 'uninstalled';
}

function collectMatchRecordTokens(record) {
  const tokens = new Set();
  pushToken(tokens, getMatchRecordPluginId(record));
  pushToken(tokens, record?.name);
  pushToken(tokens, record?.packageName);
  pushToken(tokens, record?.source);
  pushToken(tokens, record?.installSpec);
  pushToken(tokens, record?.installSource);
  pushToken(tokens, record?.installPath);
  pushToken(tokens, record?.origin);
  return tokens;
}

function getMatchRecordStatePriority(record) {
  switch (getMatchRecordStatus(record)) {
    case 'loaded':
      return 5;
    case 'disabled':
      return 4;
    case 'error':
      return 3;
    case 'configured':
      return 2;
    case 'uninstalled':
    default:
      return 1;
  }
}

function compareMatchCandidates(left, right) {
  if (getMatchRecordInstalled(left.record) !== getMatchRecordInstalled(right.record)) {
    return getMatchRecordInstalled(left.record) ? -1 : 1;
  }

  if (left.matchesPackage !== right.matchesPackage) {
    return left.matchesPackage ? -1 : 1;
  }

  const leftPriority = getMatchRecordStatePriority(left.record);
  const rightPriority = getMatchRecordStatePriority(right.record);
  if (leftPriority !== rightPriority) {
    return rightPriority - leftPriority;
  }

  if (left.score !== right.score) {
    return right.score - left.score;
  }

  if (getMatchRecordEnabled(left.record) !== getMatchRecordEnabled(right.record)) {
    return getMatchRecordEnabled(left.record) ? -1 : 1;
  }

  return getMatchRecordPluginId(left.record).localeCompare(getMatchRecordPluginId(right.record));
}

export function matchChannelPluginRecords(entry, records) {
  const definitionTokens = collectDefinitionTokens(entry);
  const packageTokens = collectDefinitionPackageTokens(entry);
  const matches = [];

  for (const record of Array.isArray(records) ? records : []) {
    const recordTokens = collectMatchRecordTokens(record);
    let score = 0;
    const recordPluginId = getMatchRecordPluginId(record);

    if ((entry?.pluginIds || []).some((pluginId) => normalizeToken(pluginId) === normalizeToken(recordPluginId))) {
      score += 100;
    }

    if ((entry?.channelKeys || []).some((channelKey) => normalizeToken(channelKey) === normalizeToken(recordPluginId))) {
      score += 80;
    }

    if (normalizeToken(entry?.id) === normalizeToken(recordPluginId)) {
      score += 70;
    }

    if (recordTokens.has(normalizeToken(entry?.packageName))) {
      score += 90;
    }

    if ((entry?.packageAliases || []).some((alias) => recordTokens.has(normalizeToken(alias)))) {
      score += 85;
    }

    for (const token of definitionTokens) {
      if (recordTokens.has(token)) {
        score += 10;
      }
    }

    const channelIds = Array.isArray(record?.channelIds) ? record.channelIds : [];
    for (const channelId of channelIds) {
      if ((entry?.channelKeys || []).some((channelKey) => normalizeToken(channelKey) === normalizeToken(channelId))) {
        score += 10;
      }
    }

    if (score <= 0) {
      continue;
    }

    matches.push({
      record,
      score,
      matchesPackage: Array.from(packageTokens).some((token) => recordTokens.has(token)),
    });
  }

  return matches.sort(compareMatchCandidates);
}

export function resolveMatchedChannelEnabled(matches) {
  return matches.some(({ record }) => (
    getMatchRecordInstalled(record) && (getMatchRecordEnabled(record) || getMatchRecordStatus(record) === 'loaded')
  ));
}

export function resolveMatchedChannelState(matches) {
  if (matches.some(({ record }) => getMatchRecordInstalled(record) && getMatchRecordStatus(record) === 'loaded')) {
    return 'loaded';
  }
  if (matches.some(({ record }) => getMatchRecordInstalled(record) && getMatchRecordStatus(record) === 'disabled')) {
    return 'disabled';
  }
  if (matches.some(({ record }) => getMatchRecordInstalled(record) && getMatchRecordStatus(record) === 'error')) {
    return 'error';
  }
  if (matches.some(({ record }) => getMatchRecordStatus(record) === 'configured')) {
    return 'configured';
  }
  return 'uninstalled';
}

export function resolveMatchedChannelVersion(matches) {
  return matches.find(({ record }) => getMatchRecordInstalled(record) && asString(record?.version))?.record.version
    || matches.find(({ record }) => asString(record?.version))?.record.version;
}

export function toMatchablePluginRecord(plugin) {
  return {
    pluginId: plugin?.id,
    name: plugin?.name,
    enabled: plugin?.enabled === true,
    installed: true,
    status: plugin?.status,
    version: plugin?.version,
    source: plugin?.source,
    origin: plugin?.origin,
    channelIds: Array.isArray(plugin?.channelIds) ? plugin.channelIds : [],
  };
}

export function buildChannelStatusRecord(entry, plugins, channelsConfig) {
  const matchablePlugins = Array.isArray(plugins) ? plugins.map(toMatchablePluginRecord) : [];
  const matches = matchChannelPluginRecords(entry, matchablePlugins);
  const selected = matches[0]?.record;
  const configKey = primaryChannelKey(entry);
  const configRoot = isObject(channelsConfig) ? channelsConfig : {};
  const configValue = configRoot[configKey];
  const accounts = isObject(configValue?.accounts) ? Object.keys(configValue.accounts) : [];
  const defaultAccount = isObject(configValue?.accounts?.default) ? configValue.accounts.default : null;
  const groups = isObject(configValue?.groups)
    ? Object.keys(configValue.groups)
    : (isObject(defaultAccount?.groups) ? Object.keys(defaultAccount.groups) : []);
  const commands = getChannelCommandSet(entry);
  const channelEnabled = typeof configValue?.enabled === 'boolean'
    ? configValue.enabled
    : (typeof defaultAccount?.enabled === 'boolean' ? defaultAccount.enabled : null);

  return {
    id: entry.id,
    displayName: getChannelDisplayName(entry),
    packageName: entry.packageName,
    primaryPluginId: primaryPluginId(entry),
    channelKeys: entry.channelKeys || [],
    installed: matches.length > 0,
    pluginEnabled: resolveMatchedChannelEnabled(matches),
    pluginStatus: matches.length > 0 ? resolveMatchedChannelState(matches) : 'missing',
    version: resolveMatchedChannelVersion(matches) || null,
    origin: selected?.origin || null,
    source: selected?.source || null,
    configPresent: configValue !== undefined,
    channelEnabled,
    accountCount: accounts.length,
    groupCount: groups.length,
    summary: getChannelSummary(entry),
    installCommand: commands.installCommand,
    updateCommand: commands.updateCommand,
    uninstallCommand: commands.uninstallCommand,
    matchedPluginIds: matches.map(({ record }) => record.pluginId),
    configKeys: getChannelConfigKeys(entry),
  };
}
