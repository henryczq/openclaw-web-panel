export type ProviderModelOption = {
  value: string;
  label: string;
  desc: string;
};

export const VOLCENGINE_ENDPOINT = 'https://ark.cn-beijing.volces.com/api/coding/v3';
export const KIMI_ENDPOINT = 'https://api.moonshot.cn/v1';

export const VOLCENGINE_MODELS: ProviderModelOption[] = [
  { value: 'doubao-seed-2.0-code', label: '豆包 Seed 2.0 Code', desc: '代码生成优先' },
  { value: 'doubao-seed-2.0-pro', label: '豆包 Seed 2.0 Pro', desc: '通用能力更强' },
  { value: 'doubao-seed-2.0-lite', label: '豆包 Seed 2.0 Lite', desc: '轻量快速响应' },
  { value: 'doubao-seed-code', label: '豆包 Seed Code', desc: '代码辅助模型' },
  { value: 'minimax-m2.5', label: 'MiniMax M2.5', desc: 'MiniMax 模型' },
  { value: 'glm-4.7', label: 'GLM-4.7', desc: '智谱 AI 模型' },
  { value: 'deepseek-v3.2', label: 'DeepSeek V3.2', desc: '深度推理与代码' },
  { value: 'kimi-k2.5', label: 'Kimi K2.5', desc: 'Ark 兼容接入的 Kimi' },
];

export const KIMI_MODELS: ProviderModelOption[] = [
  { value: 'kimi-k2.5', label: 'Kimi K2.5', desc: '新版主力模型' },
  { value: 'kimi-k2-0905-preview', label: 'Kimi K2 0905', desc: '增强代理能力' },
  { value: 'kimi-k2-0711-preview', label: 'Kimi K2 0711', desc: '稳定版本' },
  { value: 'kimi-k2-turbo-preview', label: 'Kimi K2 Turbo', desc: '更快输出速度' },
  { value: 'kimi-k2-thinking', label: 'Kimi K2 Thinking', desc: '长推理版本' },
  { value: 'kimi-k2-thinking-turbo', label: 'Kimi K2 Thinking Turbo', desc: '长推理高速版' },
  { value: 'moonshot-v1-8k', label: 'Moonshot V1 8K', desc: '短文本' },
  { value: 'moonshot-v1-32k', label: 'Moonshot V1 32K', desc: '中长文本' },
  { value: 'moonshot-v1-128k', label: 'Moonshot V1 128K', desc: '超长上下文' },
];
