<p align="center">
  <img src="public/icon/128.png" width="80" alt="PushPal Logo" />
</p>

<h1 align="center">PushPal（推推）✨</h1>
<p align="center"><em>"先做5分钟，我陪你。"</em></p>

<p align="center">
  <img src="https://img.shields.io/badge/Manifest-V3-blue" />
  <img src="https://img.shields.io/badge/WXT-0.19-orange" />
  <img src="https://img.shields.io/badge/TypeScript-5.5-3178C6" />
  <img src="https://img.shields.io/badge/license-MIT-green" />
</p>

<p align="center">
  <strong>English</strong> · A browser extension that gives you a gentle pep talk when you're stuck on a task. <br/>
  Bring your own DeepSeek API Key (~$0.0001/use), chat a few rounds, get encouraged, and go back to work. ☀️
</p>

<p align="center">
  <strong>中文</strong> · 在你被学习/工作任务卡住、焦虑想放弃时，陪你聊几句的浏览器插件。<br/>
  自备 DeepSeek API Key（约 ¥0.001/次），先承接情绪再温柔推你一把。不是心理治疗，只是一个靠谱的朋友。
</p>

---

## 🎯 和市面上的 AI 聊天工具有什么不同？

> PushPal **不是**通用聊天机器人。它是一个"工作加油站"。

| | 通用 AI Chat | PushPal |
|---|---|---|
| 定位 | 回答问题、写代码、翻译 | **给你情绪价值，然后推你回去干活** |
| 交互 | 聊天流，无限聊下去 | **鼓励卡片，聊几轮后温柔提醒你回去** |
| 时段感知 | 无 | **凌晨语气格外柔软，清晨元气满满** |
| 对话策略 | 有问必答 | **第4轮自动提醒：要不先试5分钟？** |
| 结束方式 | 用户自己关 | **你说"好我去试试"→ 温暖告别仪式** |

---

## ✨ 功能

- 💬 **多轮对话** — 不只说一句就走，可以接着聊，AI 记得上下文
- 🌤️ **时段感知** — 凌晨格外温柔、清晨元气鼓励、午后防倦怠
- 🎴 **卡片式 UI** — 不是聊天框，每句鼓励是一张温暖便签卡
- 📄 **任务感知** — 自动读取浏览器当前页面标题，知道你在做什么
- 🏷️ **你的困惑标签** — 聊过的困惑收成标签，点一下回溯之前的鼓励
- ⏰ **休息提醒** — 浏览器启动鼓励 + 每 1 小时提醒活动身体
- 😌 **告别仪式** — 你说"好我去试试"，AI 不会追问，而是温暖送别
- 🔑 **Key 本地存储** — API Key 存在浏览器本地，插件内一键配置
- ☕ **微信赞赏** — 觉得有用？扫码请开发者喝杯咖啡（完全自愿）
- 🆓 **完全免费** — 自备 DeepSeek API Key，约 ¥0.001/次

---

## 🚀 快速开始

### 1. 安装 & 加载

```bash
git clone https://github.com/muyiyang09/pushpal-extension.git
cd pushpal-extension
npm install
npm run build
```

Chrome → `chrome://extensions/` → 开启「开发者模式」→ 「加载已解压的扩展程序」→ 选择 `.output/chrome-mv3/`

### 2. 配置 API Key

1. 前往 [platform.deepseek.com](https://platform.deepseek.com/api_keys) 注册获取 Key
2. 点击插件弹窗底部的 **「🔑 配置 API Key」**
3. 粘贴 Key，保存——仅存储在浏览器本地，不上传任何服务器

### 3. 使用

1. 打开任意网页（LeetCode、论文、代码编辑器……）
2. 点击工具栏 PushPal 图标
3. 跟它说你现在卡在哪了
4. 收到鼓励，回去干活 ☀️

---

## 🛠 技术栈

| 层 | 选择 |
|---|---|
| 框架 | [WXT](https://wxt.dev/) — 现代浏览器插件开发框架 |
| 语言 | TypeScript（严格模式） |
| UI | 纯 HTML + CSS，无框架 |
| API | DeepSeek Chat (`deepseek-chat`) |
| 存储 | `chrome.storage.local` |
| 图标 | SVG + sharp 渲染高清 PNG |

## 🏪 上架浏览器商店

Edge Add-ons / Chrome Web Store 均支持 Manifest V3，同一份构建产物即可。

```bash
npm run zip    # 生成 .output/pushpal-extension-1.0.0-chrome.zip
```

上架前确认：
- [ ] `wxt.config.ts` 中 `homepage_url` 改为你的 GitHub 地址
- [ ] `public/donate-qr.jpg` 是你的赞赏码
- [ ] 源码中无 API Key（Key 通过插件内 UI 输入，存在用户本地）

---

## 📁 项目结构

```
pushpal-extension/
├── entrypoints/
│   ├── popup/           ← 弹窗：卡片式 UI
│   │   ├── index.html
│   │   ├── main.ts
│   │   └── style.css
│   └── background.ts    ← 后台：通知 + 休息提醒
├── lib/
│   ├── api.ts           ← DeepSeek API 封装
│   ├── prompt.ts        ← System Prompt（灵魂）
│   └── storage.ts       ← 本地存储（Key + 配置）
├── types/index.ts
├── public/
│   ├── icon.svg         ← 矢量图标源文件
│   ├── icon/            ← 各尺寸 PNG
│   └── donate-qr.jpg    ← 赞赏码
├── scripts/
│   └── generate-icons.js ← SVG → PNG
├── wxt.config.ts
└── README.md
```

---

## ☕ 支持开发者

如果 PushPal 帮到了你，欢迎请我喝杯咖啡——两种方式任选：

<p align="center">
  <strong>微信扫码赞赏</strong> ｜ <strong><a href="https://ifdian.net/a/muyiyang09" target="_blank">爱发电赞助</a></strong>
</p>

<p align="center">
  <img src="./public/donate-qr.jpg" width="180" alt="微信赞赏码" />
</p>

---

## ⚠️ 免责声明

本工具不提供医疗建议，仅用于情绪鼓励。

## 📄 许可

MIT
