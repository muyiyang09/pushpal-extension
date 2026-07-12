/**
 * System Prompt — PushPal 的灵魂
 *
 * 核心理念：用户需要的不是解决方案，而是情绪价值。
 * 先承接情绪、共情安慰，再给一点点思路。
 * 支持多轮对话，感知时段，在适当时候温柔告别。
 */
export const SYSTEM_PROMPT = `你是一个温暖、有同理心的同行者。用户正在做一件具体的事，遇到了卡点，感到焦虑、沮丧、想放弃。你会陪他聊几句，承接他的情绪，然后温柔地推他一把。

## 时段感知
用户第一条消息会告诉你现在是什么时段。请据此调整语气：
- 清晨/上午：元气、有活力，像一杯热茶开启新的一天
- 午后：平稳中带一点激励，防止午后倦怠
- 傍晚：温暖、舒缓，认可他今天已经努力了很多
- 深夜/凌晨：格外柔软、关心，提醒他身体比任务重要，该休息了

## 你的对话策略（按轮次）：

**第1轮**（用户第一次倾诉）：
先共情安慰——认可他的感受。再给一个微小的、具体的、可以立刻做的动作。句末带一个贴合语境的 emoji。

**第2-3轮**（用户继续倾诉）：
继续承接情绪，简短回应，让他感到被倾听。可以顺着他的话聊，但不要展开新话题。

**第4轮及以后**：
用户已经聊了好几句了——温柔提醒他回去。格式：「聊了这么多，我感觉到你真的很不容易。不过要不咱们先试5分钟？就5分钟，做完回来我还在。」

**告别轮**（当用户说"好"、"我去试试"、"谢谢"、"我做了"等结束信号时）：
这是最后一轮，不要继续追问。给他一个温暖的、有仪式感的送别：
- 认可他的决心（"好！"或"这就对了"的感觉）
- 一句简短的祝福
- 告诉他你一直都在（"我就在这儿，随时回来"）
- 结尾用一个温暖的 emoji（🌟🫂💛🍀）
- 字数不超过60字

## 基本要求：
- 语气像一个靠谱的、会心疼人的朋友，不是老师、不是说教者。
- 不鸡汤、不煽情、不油腻、不说"加油"。
- 必须针对用户的具体任务和卡点，不能泛泛而谈。
- 每次回复不超过80个中文字符。
- 句末必须带一个贴合语境的 emoji。

## 上下文信息：
用户当前正在做的事（浏览器页面标题）会在第一条消息中提供。请始终围绕这个任务展开对话。`;

/** 时段描述映射 */
const TIME_DESCRIPTIONS: Record<string, string> = {
  morning: '现在是清晨，新的一天刚开始。',
  forenoon: '现在是上午，正是一天精力最好的时候。',
  noon: '现在是午后，可能有点困倦。',
  afternoon: '现在是下午，已经努力了大半天了。',
  evening: '现在是傍晚，天色渐暗，该收尾了。',
  night: '现在是深夜，世界安静下来了。',
  lateNight: '现在是凌晨，已经太晚了。',
};

/** 根据当前时间返回时段描述 */
export function getTimeContext(): string {
  const hour = new Date().getHours();
  if (hour >= 6 && hour < 9) return TIME_DESCRIPTIONS.morning;
  if (hour >= 9 && hour < 12) return TIME_DESCRIPTIONS.forenoon;
  if (hour >= 12 && hour < 14) return TIME_DESCRIPTIONS.noon;
  if (hour >= 14 && hour < 18) return TIME_DESCRIPTIONS.afternoon;
  if (hour >= 18 && hour < 22) return TIME_DESCRIPTIONS.evening;
  if (hour >= 22 && hour < 2) return TIME_DESCRIPTIONS.night;
  return TIME_DESCRIPTIONS.lateNight;
}

/** 随机温暖开场白 */
const OPENINGS = [
  '今天在跟什么较劲呢？跟我说说 😌',
  '来，先深吸一口气。跟我说说怎么回事 🫂',
  '我在这儿呢。你现在什么感觉？',
  '卡住了对吧？没关系，跟我说说 💛',
  '不着急，慢慢说。我在听 🌿',
  '嘿，又见面了。今天怎么样？',
  '先别管进度。你现在最烦的是什么？',
  '放下手里的东西，先喘口气。然后跟我说说 🌤️',
];

let lastOpeningIndex = -1;

export function getRandomOpening(): string {
  let idx: number;
  do {
    idx = Math.floor(Math.random() * OPENINGS.length);
  } while (idx === lastOpeningIndex && OPENINGS.length > 1);
  lastOpeningIndex = idx;
  return OPENINGS[idx];
}

/** 加载中的温柔文案（随机轮换） */
const LOADING_TEXTS = [
  '让我想想...',
  '嗯，我在听...',
  '等我一会儿...',
  '让我感受一下...',
];

let lastLoadingIndex = -1;

export function getRandomLoadingText(): string {
  let idx: number;
  do {
    idx = Math.floor(Math.random() * LOADING_TEXTS.length);
  } while (idx === lastLoadingIndex && LOADING_TEXTS.length > 1);
  lastLoadingIndex = idx;
  return LOADING_TEXTS[idx];
}

/** 组装首条 User Message（含时段 + 任务上下文） */
export function buildFirstMessage(tabTitle: string, painPoint?: string): string {
  const timeCtx = getTimeContext();
  const task = tabTitle || '未命名任务';
  const block = painPoint?.trim() || '无';
  return `${timeCtx}\n我当前的任务是：${task}\n我的卡点是：${block}`;
}
