import { SYSTEM_PROMPT } from './prompt';
import { getApiKey } from './storage';
import { ApiError } from '../types';
import type { ChatMessage, DeepSeekResponse } from '../types';

const API_URL = 'https://api.deepseek.com/v1/chat/completions';
const TIMEOUT_MS = 15_000;
const MAX_RESPONSE_CHARS = 80;

/**
 * 发送多轮对话消息，返回 AI 回复
 * @param history 完整的对话历史（不含 system prompt，会自动添加）
 */
export async function sendMessage(history: ChatMessage[]): Promise<string> {
  const apiKey = await getApiKey();

  if (!apiKey) {
    throw new ApiError('请先配置 API Key。点击底部的「配置 API Key」设置。');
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
        max_tokens: 150,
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

    return content.length > MAX_RESPONSE_CHARS
      ? content.slice(0, MAX_RESPONSE_CHARS)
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
