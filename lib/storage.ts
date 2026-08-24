/**
 * PushPal 存储层
 *
 * 免费用户使用内置默认 Key（每天限量），自备 Key 的用户无限使用。
 * isPro 字段保留用于未来商业化功能（如高级 Prompt 模板）。
 */
import { storage } from 'wxt/storage';
import { DEFAULT_API_KEY, FREE_DAILY_LIMIT } from './config';
import type { ChatMessage } from '../types';

const PRO_KEY = 'local:isPro';
const API_KEY_KEY = 'local:apiKey';

/** 检查是否为 Pro 用户 */
export async function isPro(): Promise<boolean> {
  const pro = await storage.getItem<boolean>(PRO_KEY);
  return pro === true;
}

/** 设置 Pro 状态（商业化预留接口） */
export async function setPro(value: boolean): Promise<void> {
  await storage.setItem(PRO_KEY, value);
}

/** 获取用户配置的 API Key */
export async function getApiKey(): Promise<string> {
  const key = await storage.getItem<string>(API_KEY_KEY);
  return key ?? '';
}

/** 保存 API Key */
export async function setApiKey(key: string): Promise<void> {
  await storage.setItem(API_KEY_KEY, key.trim());
}

/** API Key 是否已配置 */
export async function isApiKeyConfigured(): Promise<boolean> {
  const key = await getApiKey();
  return key.length > 0;
}

// ── 免费额度 ─────────────────────────────────

const USAGE_DATE_KEY = 'local:usageDate';
const USAGE_COUNT_KEY = 'local:usageCount';

/** 实际使用的 API Key：用户自备优先，否则用免费默认 Key */
export async function getEffectiveApiKey(): Promise<string> {
  const own = await getApiKey();
  return own || DEFAULT_API_KEY;
}

/** 是否正在使用免费默认 Key（用户未配置自己的 Key） */
export async function isUsingDefaultKey(): Promise<boolean> {
  const own = await getApiKey();
  return !own;
}

/** 本地日期字符串（YYYY-MM-DD，按用户本地时区） */
function getLocalDateString(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

/** 免费用户今天剩余次数（自备 Key 则返回 Infinity 表示无限） */
export async function getRemainingFreeUses(): Promise<number> {
  const own = await getApiKey();
  if (own) return Infinity;
  const date = await storage.getItem<string>(USAGE_DATE_KEY);
  if (date !== getLocalDateString()) return FREE_DAILY_LIMIT;
  const count = await storage.getItem<number>(USAGE_COUNT_KEY);
  return Math.max(0, FREE_DAILY_LIMIT - (count ?? 0));
}

/** 消耗一次免费额度（跨天自动归零） */
export async function consumeFreeUse(): Promise<void> {
  const today = getLocalDateString();
  const date = await storage.getItem<string>(USAGE_DATE_KEY);
  if (date !== today) {
    await storage.setItem(USAGE_DATE_KEY, today);
    await storage.setItem(USAGE_COUNT_KEY, 1);
  } else {
    const count = await storage.getItem<number>(USAGE_COUNT_KEY);
    await storage.setItem(USAGE_COUNT_KEY, (count ?? 0) + 1);
  }
}

// ── 对话持久化 ────────────────────────────────

const CONVERSATION_KEY = 'local:conversation';

/** 一次完整对话的持久化快照 */
export interface SavedConversation {
  history: ChatMessage[];
  rounds: { user: string; ai: string }[];
}

/**
 * 保存当前对话（弹窗关闭后也能恢复，避免记录丢失、重复消耗额度）
 */
export async function saveConversation(
  history: ChatMessage[],
  rounds: { user: string; ai: string }[],
): Promise<void> {
  await storage.setItem(CONVERSATION_KEY, { history, rounds });
}

/** 读取上次保存的对话；没有则返回空对话 */
export async function loadConversation(): Promise<SavedConversation> {
  const saved = await storage.getItem<SavedConversation>(CONVERSATION_KEY);
  return saved ?? { history: [], rounds: [] };
}
