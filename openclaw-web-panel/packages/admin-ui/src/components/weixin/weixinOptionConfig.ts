import type { DescribedSelectOption } from '../shared/describedSelect.js';

export type WeixinDescribedOption = DescribedSelectOption;

export const WEIXIN_CUSTOM_OPTION_VALUE = '__custom__';
export const WEIXIN_DEFAULT_BASE_URL = 'https://ilinkai.weixin.qq.com';
export const WEIXIN_DEFAULT_CDN_BASE_URL = 'https://novac2c.cdn.weixin.qq.com/c2c';

export const WEIXIN_BASE_URL_OPTIONS: WeixinDescribedOption[] = [
  {
    value: WEIXIN_DEFAULT_BASE_URL,
    label: '官方微信服务',
    description: '插件默认消息接口地址，扫码登录、长轮询收消息和主动发消息通常都走这里。',
  },
  {
    value: WEIXIN_CUSTOM_OPTION_VALUE,
    label: '自定义地址',
    description: '对接代理层、自建网关或内网转发服务时使用。选择后请在下方输入完整地址。',
  },
];

export const WEIXIN_CDN_BASE_URL_OPTIONS: WeixinDescribedOption[] = [
  {
    value: WEIXIN_DEFAULT_CDN_BASE_URL,
    label: '官方微信 CDN',
    description: '插件默认媒体上传/下载地址，图片、语音、视频和文件通常都走这个地址。',
  },
  {
    value: WEIXIN_CUSTOM_OPTION_VALUE,
    label: '自定义地址',
    description: '只有在你接了自定义 CDN 代理时才需要修改；普通场景建议保持默认。',
  },
];

export const WEIXIN_FIELD_DESCRIPTIONS = {
  enabled: '关闭后会保留配置，但当前账号或默认配置不会参与微信渠道运行。',
  name: '用于面板内辨识账号的显示名称，不影响插件真实账号 ID。',
  baseUrl: '决定插件调用哪个微信后端接口地址。',
  cdnBaseUrl: '决定插件上传和下载媒体文件时使用哪个 CDN 地址。',
  routeTag: '会写入请求头 SKRouteTag。只有你的后端明确依赖该标签做路由时才需要填写。',
  logUploadUrl: '供 `openclaw openclaw-weixin logs-upload` 命令默认上传日志使用；不填则命令行里手动传 URL。',
  accountId: '命名账号的键名。要想真正作用到某个已扫码登录的微信账号，这里最好与实际账号 ID 保持一致。',
} as const;
