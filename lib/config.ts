/**
 * 全局配置 — PushPal
 *
 * ⚠️ 安全提示：浏览器插件是纯客户端的，写在这里的任何 Key 都会
 * 随插件分发而公开，任何人都能提取。下面的默认 Key 只用于「免费体验」
 * 场景，请务必在 DeepSeek 后台保持低余额作为熔断（余额用完即停），
 * 并尽快迁移到服务端代理（如 Cloudflare Worker）来做真正的限流。
 *
 * 📌 真实 Key 存放在 lib/secret.ts（已被 .gitignore 忽略，不会上传 GitHub）。
 *    首次拉取代码后，请复制 lib/secret.example.ts 为 lib/secret.ts 并填入真实值。
 */
import { SECRET_DEFAULT_API_KEY } from './secret';

/** 免费用户默认使用的 DeepSeek API Key（随插件分发，会公开） */
export const DEFAULT_API_KEY = SECRET_DEFAULT_API_KEY;

/** 免费用户每天可用的次数（UI 层限制，非安全限制） */
export const FREE_DAILY_LIMIT = 8;
