/**
 * PushPal 后台 Service Worker
 *
 * 负责：
 * - 浏览器启动时的鼓励通知
 * - 每小时休息提醒
 * - 插件安装/更新日志
 */

import { defineBackground } from 'wxt/sandbox';
import { browser } from 'wxt/browser';
import { storage } from 'wxt/storage';
import { sendMessage } from '../lib/api';
import { saveConversation } from '../lib/storage';
import { ApiError } from '../types';
import type {
  ChatMessage,
  SendMessageRequest,
  SendMessageResponse,
} from '../types';

const STARTUP_NOTIFICATION_KEY = 'local:lastStartupDate';
const BREAK_ALARM_NAME = 'break-reminder';
const BREAK_INTERVAL_MINUTES = 60;

/** 获取今天的日期 YYYY-MM-DD */
function todayStr(): string {
  return new Date().toISOString().slice(0, 10);
}

/** 检查当前是否在安静时段 (22:00 - 08:00)，避免深夜打扰 */
function isQuietHours(): boolean {
  const hour = new Date().getHours();
  return hour >= 22 || hour < 8;
}

/** 发送桌面通知 */
async function sendNotification(title: string, message: string): Promise<void> {
  await browser.notifications.create({
    type: 'basic',
    iconUrl: '/icon.svg',
    title,
    message,
    priority: 1,
  });
}

/** 浏览器启动时的鼓励 */
async function onBrowserStart(): Promise<void> {
  // 避免同一天多次启动（Service Worker 重启）重复发通知
  const lastDate = await storage.getItem<string>(STARTUP_NOTIFICATION_KEY);
  const today = todayStr();

  if (lastDate === today) return;
  if (isQuietHours()) return;

  await storage.setItem(STARTUP_NOTIFICATION_KEY, today);

  await sendNotification(
    'PushPal ✨',
    '你准备好开始新的工作了么？不管今天面对什么，我都在。',
  );
}

/** 每小时休息提醒 */
async function onBreakReminder(): Promise<void> {
  if (isQuietHours()) {
    // 安静时段不提醒，但继续设置下个闹钟
    await scheduleNextBreak();
    return;
  }

  await sendNotification(
    'PushPal ☕',
    '你已经工作一段时间了。站起来走走、喝杯水，眼睛看看远处。我帮你看着，回来继续。',
  );

  await scheduleNextBreak();
}

/** 设置下一个休息提醒闹钟 */
async function scheduleNextBreak(): Promise<void> {
  await browser.alarms.create(BREAK_ALARM_NAME, {
    delayInMinutes: BREAK_INTERVAL_MINUTES,
  });
}

// ── 代发消息（弹窗关闭也不中断请求）────────────

function isSendMessageRequest(msg: unknown): msg is SendMessageRequest {
  return (
    typeof msg === 'object' &&
    msg !== null &&
    (msg as { type?: unknown }).type === 'SEND_MESSAGE'
  );
}

/**
 * 在后台 Service Worker 中执行 AI 请求并持久化对话。
 * 这样即使用户点了弹窗外面导致 popup 销毁，请求也会跑完、结果会落盘，
 * 下次打开弹窗即可恢复，不会丢记录、也不会重复消耗额度。
 */
async function handleSendMessage(
  req: SendMessageRequest,
): Promise<SendMessageResponse> {
  try {
    const reply = await sendMessage(req.history);

    const newHistory: ChatMessage[] = [
      ...req.history,
      { role: 'assistant', content: reply },
    ];
    const newRounds = [...req.rounds, { user: req.userDisplayText, ai: reply }];
    await saveConversation(newHistory, newRounds);

    return { ok: true, reply };
  } catch (error) {
    const message =
      error instanceof ApiError ? error.message : '出了点问题，请稍后重试。';
    const statusCode = error instanceof ApiError ? error.statusCode : undefined;
    return { ok: false, error: { message, statusCode } };
  }
}

export default defineBackground(() => {
  // ── 插件安装/更新 ──
  browser.runtime.onInstalled.addListener(async (details) => {
    if (details.reason === 'install') {
      console.log('PushPal（推推）安装成功！');
      await sendNotification(
        'PushPal ✨ 安装成功',
        '先做5分钟，我陪你。记得去 lib/api.ts 配置你的 DeepSeek API Key 🔑',
      );
      // 首次安装立即设置休息提醒
      await scheduleNextBreak();
    }

    if (details.reason === 'update') {
      console.log('PushPal（推推）已更新到', browser.runtime.getManifest().version);
    }
  });

  // ── 浏览器启动 ──
  browser.runtime.onStartup.addListener(async () => {
    await onBrowserStart();
    await scheduleNextBreak();
  });

  // ── 闹钟触发 ──
  browser.alarms.onAlarm.addListener(async (alarm) => {
    if (alarm.name === BREAK_ALARM_NAME) {
      await onBreakReminder();
    }
  });

  // ── popup 代发消息 ──
  browser.runtime.onMessage.addListener(
    (message: unknown): Promise<unknown> | undefined => {
      if (isSendMessageRequest(message)) return handleSendMessage(message);
      return undefined;
    },
  );

  // ── Service Worker 每次唤醒时的兜底逻辑 ──
  // MV3 Service Worker 可能随时被终止然后重新唤醒。
  // 每次唤醒时检查是否需要发送启动鼓励、重建闹钟。
  (async () => {
    await onBrowserStart();

    // 如果闹钟不存在，重新创建
    const existingAlarm = await browser.alarms.get(BREAK_ALARM_NAME);
    if (!existingAlarm) {
      await scheduleNextBreak();
    }
  })();
});
