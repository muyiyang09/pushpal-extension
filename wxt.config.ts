import { defineConfig } from 'wxt';

export default defineConfig({
  manifest: {
    name: 'PushPal（推推）',
    short_name: '推推',
    description: '先做5分钟，我陪你。在你被任务卡住时，AI 陪你聊几句再温柔推你一把。',
    version: '1.0.1',
    author: 'muyiyang09',
    homepage_url: 'https://github.com/muyiyang09/pushpal-extension',
    permissions: ['activeTab', 'storage', 'alarms', 'notifications'],
    host_permissions: ['https://api.deepseek.com/*'],
    action: {
      default_title: 'PushPal — 给我打气！',
    },
    icons: {
      16: 'icon/16.png',
      32: 'icon/32.png',
      48: 'icon/48.png',
      96: 'icon/96.png',
      128: 'icon/128.png',
    },
    minimum_chrome_version: '88',
  },
  modules: [],
});
