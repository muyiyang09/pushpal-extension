/**
 * PushPal 存储层
 *
 * 当前为无限使用模式（用户自带 API Key，费用由用户承担）。
 * isPro 字段保留用于未来商业化功能（如高级 Prompt 模板）。
 */
import { storage } from 'wxt/storage';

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
