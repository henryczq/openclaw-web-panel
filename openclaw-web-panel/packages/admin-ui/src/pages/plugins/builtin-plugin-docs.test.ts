import { describe, expect, it } from 'vitest';
import { parseBuiltinPluginDocs } from './builtin-plugin-docs.js';

describe('parseBuiltinPluginDocs', () => {
  it('extracts per-plugin markdown and summary from the builtin plugin manual section', () => {
    const docs = parseBuiltinPluginDocs({
      title: 'manual',
      description: 'demo',
      sections: [
        {
          id: 'builtin-plugins',
          title: 'builtin',
          description: 'builtin',
          sourcePath: '/tmp/builtin-plugins.md',
          markdown: [
            '# 内置插件说明',
            '',
            '## telegram',
            'Telegram 渠道插件，负责收发 Bot 私聊和群消息。',
            '',
            '- 作用：提供 Telegram Bot 能力。',
            '',
            '## openai',
            '- 作用：把模型请求发给 OpenAI。',
          ].join('\n'),
        },
      ],
    });

    expect(docs.get('telegram')).toMatchObject({
      pluginId: 'telegram',
      summary: 'Telegram 渠道插件，负责收发 Bot 私聊和群消息。',
    });
    expect(docs.get('openai')).toMatchObject({
      pluginId: 'openai',
      summary: '作用：把模型请求发给 OpenAI。',
    });
  });
});
