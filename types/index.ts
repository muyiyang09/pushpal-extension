/** DeepSeek Chat API 请求消息 */
export interface ChatMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

/** DeepSeek Chat API 请求体 */
export interface DeepSeekRequest {
  model: string;
  messages: ChatMessage[];
  max_tokens: number;
  temperature: number;
}

/** DeepSeek Chat API 响应 */
export interface DeepSeekResponse {
  id: string;
  object: string;
  created: number;
  model: string;
  choices: {
    index: number;
    message: {
      role: 'assistant';
      content: string;
    };
    finish_reason: string;
  }[];
  usage?: {
    prompt_tokens: number;
    completion_tokens: number;
    total_tokens: number;
  };
}

/** API 调用错误 */
export class ApiError extends Error {
  constructor(
    message: string,
    public statusCode?: number,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

/** popup → background：请后台代发一条 AI 消息（弹窗关闭也不中断请求） */
export interface SendMessageRequest {
  type: 'SEND_MESSAGE';
  history: ChatMessage[];
  rounds: { user: string; ai: string }[];
  userDisplayText: string;
}

/** background → popup：发送结果 */
export type SendMessageResponse =
  | { ok: true; reply: string }
  | { ok: false; error: { message: string; statusCode?: number } };
