import { browser } from 'wxt/browser';
import {
  isApiKeyConfigured,
  setApiKey,
  getApiKey,
  getRemainingFreeUses,
  loadConversation,
} from '../../lib/storage';
import { FREE_DAILY_LIMIT } from '../../lib/config';
import {
  buildFirstMessage,
  getRandomOpening,
  getRandomLoadingText,
} from '../../lib/prompt';
import type {
  ChatMessage,
  SendMessageRequest,
  SendMessageResponse,
} from '../../types';

// ── DOM ──────────────────────────────────────
const apiKeyWarning = document.getElementById('apiKeyWarning')!;
const tabTitleEl = document.getElementById('tabTitle')!;
const welcomeState = document.getElementById('welcomeState')!;
const welcomeText = document.getElementById('welcomeText')!;
const currentCard = document.getElementById('currentCard')!;
const cardText = document.getElementById('cardText')!;
const loadingCard = document.getElementById('loadingCard')!;
const loadingText = document.getElementById('loadingText')!;
const historyDots = document.getElementById('historyDots')!;
const userTagsEl = document.getElementById('userTags')!;
const chatInput = document.getElementById('chatInput') as HTMLInputElement;
const sendBtn = document.getElementById('sendBtn') as HTMLButtonElement;
const donateBtn = document.getElementById('donateBtn')!;
const donateOverlay = document.getElementById('donateOverlay')!;
const donateCloseBtn = document.getElementById('donateCloseBtn')!;
// API Key setup
const apiKeySetupBtn = document.getElementById('apiKeySetupBtn')!;
const apiKeyStatus = document.getElementById('apiKeyStatus')!;
const apiKeyOverlay = document.getElementById('apiKeyOverlay')!;
const apiKeyInput = document.getElementById('apiKeyInput') as HTMLInputElement;
const apiKeySaveBtn = document.getElementById('apiKeySaveBtn')!;
const apiKeyCloseBtn = document.getElementById('apiKeyCloseBtn')!;
const apiKeyMsg = document.getElementById('apiKeyMsg')!;

// ── 状态 ──────────────────────────────────────
let currentTabTitle = '';
let history: ChatMessage[] = [];
let rounds: { user: string; ai: string }[] = [];
let isFirstMessage = true;
let isWaiting = false;
let currentRoundIndex = -1;

// ── API Key UI ───────────────────────────────
async function refreshApiKeyStatus(): Promise<void> {
  const hasApiKey = await isApiKeyConfigured();
  if (hasApiKey) {
    apiKeyStatus.textContent = '自己的 Key · 无限';
    apiKeySetupBtn.classList.add('configured');
    apiKeyWarning.classList.add('hidden');
  } else {
    const remaining = await getRemainingFreeUses();
    apiKeyStatus.textContent = `免费额度 ${remaining}/${FREE_DAILY_LIMIT}`;
    apiKeySetupBtn.classList.remove('configured');
    apiKeyWarning.classList.add('hidden');
  }
}

function showApiKeyMsg(text: string, type: 'success' | 'error'): void {
  apiKeyMsg.textContent = text;
  apiKeyMsg.className = 'api-key-msg ' + type;
  apiKeyMsg.classList.remove('hidden');
  setTimeout(() => apiKeyMsg.classList.add('hidden'), 2500);
}

async function handleSaveApiKey(): Promise<void> {
  const key = apiKeyInput.value.trim();
  if (!key) {
    showApiKeyMsg('请输入 API Key', 'error');
    return;
  }
  if (!key.startsWith('sk-')) {
    showApiKeyMsg('API Key 格式不正确，应以 sk- 开头', 'error');
    return;
  }

  await setApiKey(key);
  apiKeyInput.value = '';
  apiKeyOverlay.classList.add('hidden');
  await refreshApiKeyStatus();
  showApiKeyMsg('API Key 已保存', 'success');
  // 把欢迎文字恢复正常
  welcomeText.textContent = getRandomOpening();

  // 如果之前是因为没 Key 被挡住的，现在可以正常用了
  if (!isFirstMessage) {
    // 用户已经在对话中，不加干扰
  }
}

// ── 历史圆点 + 用户标签 ─────────────────────
function updateHistoryDots(): void {
  historyDots.innerHTML = '';
  userTagsEl.innerHTML = '';
  if (rounds.length === 0) {
    historyDots.classList.add('hidden');
    userTagsEl.classList.add('hidden');
    return;
  }
  historyDots.classList.remove('hidden');
  userTagsEl.classList.remove('hidden');

  rounds.forEach((round, i) => {
    const dot = document.createElement('span');
    dot.className = 'dot' + (i === currentRoundIndex ? ' current' : '');
    dot.title = `第 ${i + 1} 轮`;
    dot.addEventListener('click', () => showRound(i));
    historyDots.appendChild(dot);

    const tag = document.createElement('span');
    tag.className = 'user-tag' + (i === currentRoundIndex ? ' active' : '');
    tag.textContent = round.user.length > 20 ? round.user.slice(0, 20) + '...' : round.user;
    tag.title = round.user;
    tag.addEventListener('click', () => showRound(i));
    userTagsEl.appendChild(tag);
  });
}

function showRound(index: number): void {
  if (index < 0 || index >= rounds.length) return;
  currentRoundIndex = index;
  cardText.textContent = rounds[index].ai;
  currentCard.classList.remove('hidden');
  welcomeState.classList.add('hidden');
  loadingCard.classList.add('hidden');
  updateHistoryDots();
}

// ── UI 状态 ──────────────────────────────────
function showWelcome(): void {
  welcomeState.classList.remove('hidden');
  currentCard.classList.add('hidden');
  loadingCard.classList.add('hidden');
}

function showLoading(): void {
  welcomeState.classList.add('hidden');
  currentCard.classList.add('hidden');
  loadingCard.classList.remove('hidden');
  loadingText.textContent = getRandomLoadingText();
}

function showCard(text: string): void {
  welcomeState.classList.add('hidden');
  loadingCard.classList.add('hidden');
  currentCard.classList.remove('hidden');
  cardText.textContent = text;
  currentCard.classList.remove('encourage-card');
  void (currentCard as HTMLElement).offsetHeight;
  currentCard.classList.add('encourage-card');
}

function setInputEnabled(enabled: boolean): void {
  isWaiting = !enabled;
  chatInput.disabled = !enabled;
  sendBtn.disabled = !enabled;
}

// ── 核心：发送 ────────────────────────────────
async function handleSend(): Promise<void> {
  const text = chatInput.value.trim();
  if (!text || isWaiting) return;

  chatInput.value = '';
  setInputEnabled(false);

  let userDisplayText = text;
  let userHistoryText: string;

  if (isFirstMessage) {
    isFirstMessage = false;
    userHistoryText = buildFirstMessage(currentTabTitle, text);
  } else {
    userHistoryText = text;
  }

  history.push({ role: 'user', content: userHistoryText });
  showLoading();

  try {
    const response = await browser.runtime.sendMessage<
      SendMessageRequest,
      SendMessageResponse
    >({
      type: 'SEND_MESSAGE',
      history,
      rounds,
      userDisplayText,
    });

    if (!response || !response.ok) {
      const msg = response?.error?.message ?? '后台无响应，请稍后重试。';
      // 免费额度用完 / 未配置 Key 时，弹出 Key 设置框
      if (msg.includes('配置 API Key')) {
        showWelcome();
        apiKeyOverlay.classList.remove('hidden');
        apiKeyInput.focus();
        return;
      }
      showCard(`⚠️ ${msg}`);
      return;
    }

    history.push({ role: 'assistant', content: response.reply });
    rounds.push({ user: userDisplayText, ai: response.reply });
    currentRoundIndex = rounds.length - 1;
    showCard(response.reply);
    updateHistoryDots();
    await refreshApiKeyStatus();
  } catch (error) {
    // 后台 Service Worker 未响应 / 消息通道异常
    const msg =
      error instanceof Error && error.message
        ? error.message
        : '出了点问题，请稍后重试。';
    showCard(`⚠️ ${msg}`);
  } finally {
    setInputEnabled(true);
    chatInput.focus();
  }
}

// ── 获取页面标题 ─────────────────────────────
async function loadTabTitle(): Promise<void> {
  try {
    const [tab] = await browser.tabs.query({ active: true, currentWindow: true });
    currentTabTitle = tab?.title ?? '';
    tabTitleEl.textContent = currentTabTitle
      ? `📄 ${currentTabTitle}`
      : '📄 未识别当前页面';
  } catch {
    tabTitleEl.textContent = '📄 无法读取页面标题';
  }
}

// ── 初始化 ───────────────────────────────────
async function init(): Promise<void> {
  await refreshApiKeyStatus();
  welcomeText.textContent = getRandomOpening();

  await loadTabTitle();

  // 恢复上次的对话：弹窗关闭（点到外面）后记录不丢失，也避免重问浪费额度
  const saved = await loadConversation();
  history = saved.history;
  rounds = saved.rounds;
  if (rounds.length > 0) {
    isFirstMessage = false;
    currentRoundIndex = rounds.length - 1;
    showCard(rounds[currentRoundIndex].ai);
    updateHistoryDots();
  }

  sendBtn.addEventListener('click', handleSend);
  chatInput.addEventListener('keydown', (event) => {
    if (event.key === 'Enter' && !isWaiting) {
      event.preventDefault();
      handleSend();
    }
  });

  // API Key 设置
  apiKeySetupBtn.addEventListener('click', () => {
    getApiKey().then((key) => { apiKeyInput.value = key; });
    apiKeyOverlay.classList.remove('hidden');
    apiKeyInput.focus();
  });
  apiKeySaveBtn.addEventListener('click', handleSaveApiKey);
  apiKeyCloseBtn.addEventListener('click', () => {
    apiKeyOverlay.classList.add('hidden');
    apiKeyInput.value = '';
  });
  apiKeyOverlay.addEventListener('click', (event) => {
    if (event.target === apiKeyOverlay) {
      apiKeyOverlay.classList.add('hidden');
      apiKeyInput.value = '';
    }
  });
  apiKeyInput.addEventListener('keydown', (event) => {
    if (event.key === 'Enter') handleSaveApiKey();
  });

  // 打赏
  donateBtn.addEventListener('click', () => donateOverlay.classList.remove('hidden'));
  donateCloseBtn.addEventListener('click', () => donateOverlay.classList.add('hidden'));
  donateOverlay.addEventListener('click', (event) => {
    if (event.target === donateOverlay) donateOverlay.classList.add('hidden');
  });

  chatInput.focus();
}

document.addEventListener('DOMContentLoaded', init);
