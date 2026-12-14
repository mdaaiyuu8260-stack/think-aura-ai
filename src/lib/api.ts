import type {
  ActionPlanResult,
  ChatDepth,
  DecisionResult,
  StudyDepth,
  StudyLanguage,
  StudyResult,
  ThoughtAnalysisResult,
} from '../types';

async function postJson<T>(url: string, body: unknown, signal?: AbortSignal): Promise<T> {
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
    signal,
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(
      typeof data?.error === 'string'
        ? data.error
        : `Request failed with status ${res.status}.`
    );
  }
  return data as T;
}

export async function streamChatMessage(params: {
  messages: Array<{ role: 'user' | 'assistant'; content: string }>;
  depth: ChatDepth;
  onChunk: (delta: string) => void;
  signal?: AbortSignal;
}): Promise<string> {
  const res = await fetch('/api/chat', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      messages: params.messages,
      depth: params.depth,
    }),
    signal: params.signal,
  });

  if (!res.ok) {
    const errBody = await res.json().catch(() => ({}));
    throw new Error(
      typeof errBody?.error === 'string'
        ? errBody.error
        : `Chat request failed (${res.status}).`
    );
  }

  if (!res.body) {
    throw new Error('Streaming response body is unavailable.');
  }

  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';
  let accumulated = '';

  while (true) {
    const { value, done } = await reader.read();
    if (done) break;

    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split('\n');
    buffer = lines.pop() ?? '';

    for (const rawLine of lines) {
      const line = rawLine.trim();
      if (!line.startsWith('data:')) continue;
      const payloadStr = line.slice(5).trim();
      if (!payloadStr) continue;

      let parsed: { text?: string; done?: boolean; error?: string };
      try {
        parsed = JSON.parse(payloadStr);
      } catch {
        continue;
      }

      if (parsed.error) {
        throw new Error(parsed.error);
      }
      if (parsed.text) {
        accumulated += parsed.text;
        params.onChunk(parsed.text);
      }
    }
  }

  return accumulated;
}

export function requestThoughtAnalysis(payload: {
  thought: string;
  context?: string;
}): Promise<ThoughtAnalysisResult> {
  return postJson<ThoughtAnalysisResult>('/api/analyze-thought', payload);
}

export function requestDecisionEvaluation(payload: {
  dilemma: string;
  options: string[];
  criteria: string[];
}): Promise<DecisionResult> {
  return postJson<DecisionResult>('/api/decide', payload);
}

export function requestActionPlan(payload: {
  goal: string;
  timeframe: string;
  dailyCapacity: string;
  constraints?: string;
}): Promise<ActionPlanResult> {
  return postJson<ActionPlanResult>('/api/plan', payload);
}

export function requestStudySolution(payload: {
  question: string;
  subject: string;
  language: StudyLanguage;
  depth: StudyDepth;
  imageBase64?: string;
  imageMimeType?: string;
}): Promise<StudyResult> {
  return postJson<StudyResult>('/api/study', payload);
}
