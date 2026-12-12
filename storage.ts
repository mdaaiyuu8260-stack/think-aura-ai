import type {
  ChatSession,
  SavedActionPlan,
  SavedDecision,
  SavedStudySolution,
  SavedThoughtAnalysis,
} from '../types';

const KEYS = {
  chats: 'think_aura_chats_v1',
  thoughts: 'think_aura_thoughts_v1',
  decisions: 'think_aura_decisions_v1',
  plans: 'think_aura_plans_v1',
  studies: 'think_aura_studies_v1',
} as const;

export function generateId(prefix = 'id'): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}_${crypto.randomUUID().slice(0, 10)}`;
  }
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeJson<T>(key: string, value: T): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function loadChatSessions(): ChatSession[] {
  return readJson<ChatSession[]>(KEYS.chats, []);
}

export function saveChatSessions(sessions: ChatSession[]): void {
  writeJson(KEYS.chats, sessions.slice(0, 50));
}

export function loadThoughtHistory(): SavedThoughtAnalysis[] {
  return readJson<SavedThoughtAnalysis[]>(KEYS.thoughts, []);
}

export function saveThoughtHistory(items: SavedThoughtAnalysis[]): void {
  writeJson(KEYS.thoughts, items.slice(0, 25));
}

export function loadDecisionHistory(): SavedDecision[] {
  return readJson<SavedDecision[]>(KEYS.decisions, []);
}

export function saveDecisionHistory(items: SavedDecision[]): void {
  writeJson(KEYS.decisions, items.slice(0, 25));
}

export function loadActionPlanHistory(): SavedActionPlan[] {
  return readJson<SavedActionPlan[]>(KEYS.plans, []);
}

export function saveActionPlanHistory(items: SavedActionPlan[]): void {
  writeJson(KEYS.plans, items.slice(0, 25));
}

export function loadStudyHistory(): SavedStudySolution[] {
  return readJson<SavedStudySolution[]>(KEYS.studies, []);
}

export function saveStudyHistory(items: SavedStudySolution[]): void {
  writeJson(KEYS.studies, items.slice(0, 25));
}

export function formatRelativeTime(timestamp: number): string {
  const diffMs = Date.now() - timestamp;
  const diffMin = Math.floor(diffMs / 60000);
  if (diffMin < 1) return 'Just now';
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDay = Math.floor(diffHr / 24);
  if (diffDay < 7) return `${diffDay}d ago`;
  return new Date(timestamp).toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
  });
}

export function deriveChatTitle(firstMessage: string): string {
  const cleaned = firstMessage.replace(/\s+/g, ' ').trim();
  if (!cleaned) return 'New Conversation';
  if (cleaned.length <= 42) return cleaned;
  return `${cleaned.slice(0, 42).trimEnd()}...`;
}
