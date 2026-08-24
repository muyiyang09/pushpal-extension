import { SYSTEM_PROMPT } from './prompt';
import {
  getEffectiveApiKey,
  isUsingDefaultKey,
  getRemainingFreeUses,
  consumeFreeUse,
} from './storage';
import { ApiError } from '../types';
import type { ChatMessage, DeepSeekResponse } from '../types';

const API_URL = 'https://api.deepseek.com/v1/chat/completions';
const TIMEOUT_MS = 15_000;
// 安全上限（按码点计）：比系统提示的 80 字留出余量，避免把结尾 emoji 截掉
const MAX_RESPONSE_CHARS = 120;

/**
 * 发送多轮对话消息，返回 AI 回复
 * @param history 完整的对话历史（不含 system prompt，会自动添加）
 */
export async function sendMessage(history: ChatMessage[]): Promise<string> {
  const usingDefault = await isUsingDefaultKey();
  const apiKey = await getEffectiveApiKey();

  if (usingDefault) {
    const remaining = await getRemainingFreeUses();
    if (remaining <= 0) {
      throw new ApiError(
        '今日免费次数已用完。点击底部「配置 API Key」绑定你自己的 Key，即可无限使用。',
        429,
      );
    }
  }

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), TIMEOUT_MS);

  const messages: ChatMessage[] = [
    { role: 'system', content: SYSTEM_PROMPT },
    ...history,
  ];

  try {
    const response = await fetch(API_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: 'deepseek-chat',
        messages,
        // 留足 token 预算，避免回复未说完就被 finish_reason=length 硬切断
        max_tokens: 300,
        temperature: 1.0,
      }),
      signal: controller.signal,
    });

    clearTimeout(timeoutId);

    if (!response.ok) {
      const errorText = await response.text().catch(() => '未知错误');
      if (response.status === 401) {
        throw new ApiError('API Key 无效，请重新设置。', 401);
      }
      if (response.status === 429) {
        throw new ApiError('请求过于频繁，请稍后再试。', 429);
      }
      if (response.status === 402) {
        throw new ApiError('DeepSeek 账户余额不足，请充值后重试。', 402);
      }
      throw new ApiError(
        `API 请求失败 (${response.status})：${errorText}`,
        response.status,
      );
    }

    const data: DeepSeekResponse = await response.json();
    const content = data.choices?.[0]?.message?.content?.trim() ?? '';

    if (!content) {
      throw new ApiError('AI 未返回有效内容，请稍后重试。');
    }

    if (usingDefault) await consumeFreeUse();

    // 按码点（而非 UTF-16 码元）截断，避免把 emoji 代理对切成乱码 "�"
    const chars = Array.from(content);
    return chars.length > MAX_RESPONSE_CHARS
      ? chars.slice(0, MAX_RESPONSE_CHARS).join('').trimEnd()
      : content;
  } catch (error) {
    clearTimeout(timeoutId);

    if (error instanceof ApiError) throw error;
    if (error instanceof DOMException && error.name === 'AbortError') {
      throw new ApiError('请求超时，请检查网络连接后重试。');
    }
    if (error instanceof TypeError && error.message.includes('fetch')) {
      throw new ApiError('网络连接失败，请检查网络后重试。');
    }
    throw new ApiError(`未知错误：${String(error)}`);
  }
}
