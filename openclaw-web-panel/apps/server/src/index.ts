import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import cors from 'cors';
import express from 'express';
import {
  AboutManager,
  CachedStateService,
  ChannelPluginManager,
  ConfigSectionManager,
  ConfigDiagnosticsManager,
  ConfigStore,
  DingtalkAutomationManager,
  DingtalkManager,
  EnvironmentManager,
  FeishuManager,
  FeishuOnboardAdapter,
  FeishuOnboardService,
  InstallManager,
  ManualManager,
  ManagedQqManager,
  ManagedWecomManager,
  MessageTargetManager,
  MessageTestManager,
  ModelManager,
  PluginManager,
  ProviderAuthManager,
  QqAutomationManager,
  RouteWorkspaceManager,
  WorkspaceDocsManager,
  WecomOnboardAdapter,
  WecomOnboardService,
  WechatMpManager,
  WeixinManager,
} from '@openclaw-web-panel/admin-core';
import { PanelAuthManager } from './auth.js';
import { logger, httpLogger, createLogger } from './logger.js';
import { createAiRouter } from './routes/ai.js';
import { createAboutRouter } from './routes/about.js';
import { createAuthRouter } from './routes/auth.js';
import { createChannelPluginsRouter } from './routes/channel-plugins.js';
import { createConfigRouter } from './routes/config.js';
import { createDingtalkAutomationRouter } from './routes/dingtalk-automation.js';
import { createDingtalkRouter } from './routes/dingtalk.js';
import { createDiagnosticsRouter } from './routes/diagnostics.js';
import { createEnvironmentsRouter } from './routes/environments.js';
import { createFeishuRouter } from './routes/feishu.js';
import { createFeishuOnboardRouter } from './routes/feishu-onboard.js';
import { createInstallRouter } from './routes/install.js';
import { createMessageRouter } from './routes/message.js';
import { createMetaRouter } from './routes/meta.js';
import { createManualRouter } from './routes/manual.js';
import { createPluginsRouter } from './routes/plugins.js';
import { createQqAutomationRouter } from './routes/qq-automation.js';
import { createQqRouter } from './routes/qq.js';
import { createRouteWorkspaceRouter } from './routes/route-workspace.js';
import { createWechatMpRouter } from './routes/wechat-mp.js';
import { createWecomOnboardRouter } from './routes/wecom-onboard.js';
import { createWecomRouter } from './routes/wecom.js';
import { createWeixinRouter } from './routes/weixin.js';
import { createWorkspaceDocsRouter } from './routes/workspace-docs.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
const defaultPort = process.env.NODE_ENV === 'production' ? '1893' : '3100';
const port = Number.parseInt(process.env.PORT || defaultPort, 10);

const environmentManager = new EnvironmentManager();
environmentManager.initialize();

const configStore = new ConfigStore();
const configSectionManager = new ConfigSectionManager(configStore);
const feishuManager = new FeishuManager(configStore);
const feishuOnboardAdapter = new FeishuOnboardAdapter(configStore);
const feishuOnboardService = new FeishuOnboardService(feishuOnboardAdapter);
const dingtalkManager = new DingtalkManager(configStore);
const dingtalkAutomationManager = new DingtalkAutomationManager();
const qqManager = new ManagedQqManager(configStore);
const qqAutomationManager = new QqAutomationManager();
const wecomManager = new ManagedWecomManager(configStore);
const wecomOnboardAdapter = new WecomOnboardAdapter(configStore);
const wecomOnboardService = new WecomOnboardService(wecomOnboardAdapter);
const wechatMpManager = new WechatMpManager(configStore);
const weixinManager = new WeixinManager(configStore);
const messageTargetManager = new MessageTargetManager();
const messageTestManager = new MessageTestManager();
const routeWorkspaceManager = new RouteWorkspaceManager(configStore);
const modelManager = new ModelManager(configStore);
const workspaceDocsManager = new WorkspaceDocsManager(
  configStore,
  modelManager,
  undefined,
  path.resolve(__dirname, '../../../content'),
);
const providerAuthManager = new ProviderAuthManager();
const aboutManager = new AboutManager(path.resolve(__dirname, '../../../content/about.md'));
const manualManager = new ManualManager(path.resolve(__dirname, '../../../content/manual'));
const pluginManager = new PluginManager(configStore);
const pluginStateService = new CachedStateService({
  resource: 'plugins-state',
  ttlMs: 15_000,
  loadFresh: () => pluginManager.list(),
});
const installManager = new InstallManager(configStore);
const channelPluginManager = new ChannelPluginManager(pluginManager);
const channelPluginsStateService = new CachedStateService({
  resource: 'channel-plugins',
  ttlMs: 15_000,
  loadFresh: () => channelPluginManager.getState(),
});
const diagnosticsManager = new ConfigDiagnosticsManager(
  configStore,
  modelManager,
  installManager,
  channelPluginManager,
  feishuManager,
  dingtalkManager,
  qqManager,
  wecomManager,
  wechatMpManager,
  weixinManager,
  routeWorkspaceManager,
);
const installStateService = new CachedStateService({
  resource: 'install-state',
  ttlMs: 15_000,
  loadFresh: () => installManager.getState(),
});
const diagnosticsStateService = new CachedStateService({
  resource: 'diagnostics-state',
  ttlMs: 60_000,
  loadFresh: () => diagnosticsManager.getState(),
});
const authManager = new PanelAuthManager();

logger.info(authManager.getDiagnostics(), 'Admin auth mode initialized');

app.use(cors({
  origin: true,
  credentials: true,
}));
app.use(httpLogger);
app.use(express.json({ limit: '4mb' }));

app.use('/api/auth', createAuthRouter(authManager));
app.use('/api', authManager.createRequireAuthMiddleware());
app.use('/api/meta', createMetaRouter(environmentManager));
app.use('/api/about', createAboutRouter(aboutManager));
app.use('/api/manual', createManualRouter(manualManager));
app.use('/api/config', createConfigRouter(configStore, configSectionManager));
app.use('/api/environments', createEnvironmentsRouter(environmentManager));
app.use('/api/feishu/onboard', createFeishuOnboardRouter(feishuOnboardService));
app.use('/api/feishu', createFeishuRouter(feishuManager));
app.use('/api/dingtalk/automation', createDingtalkAutomationRouter(dingtalkAutomationManager));
app.use('/api/dingtalk', createDingtalkRouter(dingtalkManager));
app.use('/api/qq/automation', createQqAutomationRouter(qqAutomationManager));
app.use('/api/qq', createQqRouter(qqManager));
app.use('/api/wecom/onboard', createWecomOnboardRouter(wecomOnboardService));
app.use('/api/wecom', createWecomRouter(wecomManager));
app.use('/api/wechat-mp', createWechatMpRouter(wechatMpManager));
app.use('/api/weixin', createWeixinRouter(weixinManager));
app.use('/api/route-workspace', createRouteWorkspaceRouter(routeWorkspaceManager));
app.use('/api/workspace-docs', createWorkspaceDocsRouter(workspaceDocsManager));
app.use('/api/message', createMessageRouter(messageTestManager, messageTargetManager));
app.use('/api/ai', createAiRouter(modelManager, providerAuthManager));
app.use('/api/plugins', createPluginsRouter(pluginManager, pluginStateService));
app.use('/api/channel-plugins', createChannelPluginsRouter(channelPluginManager, channelPluginsStateService));
app.use('/api/diagnostics', createDiagnosticsRouter(diagnosticsManager, diagnosticsStateService));
app.use('/api/install', createInstallRouter(installManager, installStateService));

const webDistPath = path.resolve(__dirname, '../../web/dist');
if (fs.existsSync(webDistPath)) {
  app.use(express.static(webDistPath));
  app.get('/{*path}', (_req, res) => {
    res.sendFile(path.join(webDistPath, 'index.html'));
  });
}

app.listen(port, () => {
  logger.info(`OpenClaw web panel server listening on http://localhost:${port}`);
});

void channelPluginsStateService.refreshInBackground();
void pluginStateService.refreshInBackground();
void installStateService.refreshInBackground();
