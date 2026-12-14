import React, { useEffect, useRef, useState } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import {
  ArrowRight,
  ArrowUp,
  Check,
  Copy,
  RefreshCw,
  Square,
} from 'lucide-react';
import type { ChatDepth, ChatSession, WorkspaceMode } from '../types';
import { formatRelativeTime } from '../lib/storage';

const HERO_PRISM_IMAGE = '/src/assets/images/aura_prism_backdrop_1797095432025.jpg';

interface AuraChatViewProps {
  session: ChatSession | null;
  depth: ChatDepth;
  onChangeDepth: (depth: ChatDepth) => void;
  isStreaming: boolean;
  error: string | null;
  onSendMessage: (content: string) => void;
  onStopStreaming: () => void;
  onRegenerateLast: () => void;
  onSwitchMode: (mode: WorkspaceMode) => void;
}

const STARTER_PROMPTS = [
  {
    title: 'Untangle a tough problem',
    prompt:
      'Help me break down why I keep procrastinating on my most important weekly project and design a realistic reset.',
    meta: 'First-principles reasoning',
  },
  {
    title: 'Compare two career paths',
    prompt:
      'I am choosing between staying at a stable job with steady pay versus joining an early-stage startup with equity. Walk me through the key factors.',
    meta: 'Strategic clarity',
  },
  {
    title: 'Explain a concept in Hinglish',
    prompt:
      'Newton ke teeno laws of motion simple Hinglish mein real-life examples ke saath samjhao.',
    meta: 'Multilingual learning',
  },
  {
    title: 'Structure a 14-day sprint',
    prompt:
      'Build a focused 14-day learning sprint to go from beginner to building a clean full-stack portfolio app.',
    meta: 'Execution roadmap',
  },
];

export function AuraChatView({
  session,
  depth,
  onChangeDepth,
  isStreaming,
  error,
  onSendMessage,
  onStopStreaming,
  onRegenerateLast,
  onSwitchMode,
}: AuraChatViewProps) {
  const [input, setInput] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [heroImgFailed, setHeroImgFailed] = useState(false);
  const scrollAnchorRef = useRef<HTMLDivElement | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  const messages = session?.messages ?? [];

  useEffect(() => {
    scrollAnchorRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [messages.length, messages[messages.length - 1]?.content]);

  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(el.scrollHeight, 180)}px`;
  }, [input]);

  const handleSubmit = (e?: React.FormEvent) => {
    e?.preventDefault();
    const trimmed = input.trim();
    if (!trimmed || isStreaming) return;
    setInput('');
    onSendMessage(trimmed);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit();
    }
  };

  const handleCopy = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      setTimeout(() => setCopiedId((prev) => (prev === id ? null : prev)), 1800);
    } catch {
      // Clipboard unavailable in restricted context
    }
  };

  return (
    <div className="flex flex-1 min-h-0 flex-col">
      {/* Main Scroll Viewport */}
      <div className="flex-1 overflow-y-auto px-4 sm:px-6 lg:px-10 py-6">
        <div className="mx-auto max-w-4xl">
          {messages.length === 0 ? (
            <div className="space-y-8 pt-2 pb-6">
              {/* Hero focal glass panel */}
              <div className="relative overflow-hidden rounded-2xl aura-glass">
                {!heroImgFailed ? (
                  <img
                    src={HERO_PRISM_IMAGE}
                    alt="Dark glass prism refracting electric blue and violet light"
                    referrerPolicy="no-referrer"
                    onError={() => setHeroImgFailed(true)}
                    className="absolute inset-0 h-full w-full object-cover opacity-55 pointer-events-none"
                  />
                ) : (
                  <div
                    className="absolute inset-0 pointer-events-none"
                    style={{
                      background:
                        'radial-gradient(circle at 75% 35%, rgba(59,130,246,0.3), rgba(124,58,237,0.22) 42%, rgba(6,9,19,0.92) 78%)',
                    }}
                  />
                )}
                <div className="absolute inset-0 bg-gradient-to-r from-[#060A16]/95 via-[#080E20]/82 to-[#0A1024]/55 pointer-events-none" />

                <div className="relative z-10 px-6 py-9 sm:px-10 sm:py-12 max-w-2xl">
                  <p className="text-xs font-medium tracking-wide text-blue-300/90">
                    THINK AURA AI · Personal Reasoning Partner
                  </p>
                  <h1 className="mt-3 font-display text-3xl sm:text-4xl lg:text-[42px] font-bold leading-[1.12] tracking-tight text-white">
                    Think Clearly.{' '}
                    <span className="aura-gradient-text">Solve Smarter.</span>
                  </h1>
                  <p className="mt-4 text-sm sm:text-base text-slate-300 leading-relaxed max-w-xl">
                    Ask anything in English, Hindi, or Hinglish—or jump straight into structured
                    thinking workflows for analyzing thoughts, weighing decisions, planning goals,
                    and mastering study topics.
                  </p>

                  <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs font-medium text-slate-300">
                    <button
                      type="button"
                      onClick={() => onSwitchMode('thought')}
                      className="inline-flex items-center gap-1.5 hover:text-blue-300 transition-colors cursor-pointer"
                    >
                      <span>Thought Analyzer</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                    <span className="text-slate-600" aria-hidden="true">·</span>
                    <button
                      type="button"
                      onClick={() => onSwitchMode('decision')}
                      className="inline-flex items-center gap-1.5 hover:text-blue-300 transition-colors cursor-pointer"
                    >
                      <span>Decision Maker</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                    <span className="text-slate-600" aria-hidden="true">·</span>
                    <button
                      type="button"
                      onClick={() => onSwitchMode('planner')}
                      className="inline-flex items-center gap-1.5 hover:text-blue-300 transition-colors cursor-pointer"
                    >
                      <span>Action Planner</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                    <span className="text-slate-600" aria-hidden="true">·</span>
                    <button
                      type="button"
                      onClick={() => onSwitchMode('study')}
                      className="inline-flex items-center gap-1.5 hover:text-blue-300 transition-colors cursor-pointer"
                    >
                      <span>Study Solver</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </div>

              {/* Quick starter prompts */}
              <div>
                <h2 className="text-sm font-semibold text-slate-300 mb-3.5">
                  Start a conversation
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  {STARTER_PROMPTS.map((item) => (
                    <button
                      key={item.title}
                      type="button"
                      onClick={() => onSendMessage(item.prompt)}
                      className="group text-left rounded-2xl aura-glass-subtle p-4 sm:p-5 hover:border-blue-400/35 hover:bg-[#111A33]/75 transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <p className="font-display text-[15px] font-semibold text-white group-hover:text-blue-200 transition-colors">
                          {item.title}
                        </p>
                        <ArrowRight className="h-4 w-4 shrink-0 text-slate-500 group-hover:text-blue-300 group-hover:translate-x-0.5 transition-all mt-0.5" />
                      </div>
                      <p className="mt-2 text-xs text-slate-400 line-clamp-2 leading-relaxed">
                        {item.prompt}
                      </p>
                      <p className="mt-3 text-[11px] text-slate-500">{item.meta}</p>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          ) : (
            <div className="space-y-6 pb-4">
              {messages.map((msg, idx) => {
                const isUser = msg.role === 'user';
                const isLastAssistant = !isUser && idx === messages.length - 1;

                return (
                  <article
                    key={msg.id}
                    className={`flex flex-col ${isUser ? 'items-end' : 'items-start'}`}
                  >
                    <div className="mb-1.5 flex items-center gap-2 text-xs text-slate-400 px-1">
                      <span className="font-medium text-slate-300">
                        {isUser ? 'You' : 'AURA AI'}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums text-[11px] text-slate-500">
                        {formatRelativeTime(msg.createdAt)}
                      </span>
                    </div>

                    {isUser ? (
                      <div className="max-w-[85%] sm:max-w-[75%] rounded-2xl rounded-tr-sm aura-gradient-bg px-4 py-3 text-[15px] leading-relaxed text-white shadow-md shadow-blue-900/20 whitespace-pre-wrap break-words">
                        {msg.content}
                      </div>
                    ) : (
                      <div className="w-full rounded-2xl aura-glass px-5 py-4 sm:px-6 sm:py-5">
                        {msg.content ? (
                          <div className="aura-prose">
                            <ReactMarkdown remarkPlugins={[remarkGfm]}>
                              {msg.content}
                            </ReactMarkdown>
                            {isStreaming && isLastAssistant && (
                              <span
                                className="inline-block h-4 w-1.5 ml-1 align-middle bg-blue-400 animate-pulse rounded-xs"
                                aria-label="Generating response"
                              />
                            )}
                          </div>
                        ) : (
                          <div className="flex items-center gap-2.5 text-sm text-slate-400 py-1">
                            <span className="h-3.5 w-3.5 rounded-full border-2 border-blue-400 border-t-transparent animate-spin" />
                            <span>Thinking through your question...</span>
                          </div>
                        )}

                        {msg.content && !(isStreaming && isLastAssistant) && (
                          <div className="mt-4 pt-3 border-t border-white/[0.07] flex items-center gap-4 text-xs text-slate-400">
                            <button
                              type="button"
                              onClick={() => handleCopy(msg.id, msg.content)}
                              className="inline-flex items-center gap-1.5 hover:text-white transition-colors cursor-pointer"
                            >
                              {copiedId === msg.id ? (
                                <>
                                  <Check className="h-3.5 w-3.5 text-emerald-400" />
                                  <span className="text-emerald-300">Copied</span>
                                </>
                              ) : (
                                <>
                                  <Copy className="h-3.5 w-3.5" />
                                  <span>Copy</span>
                                </>
                              )}
                            </button>

                            {isLastAssistant && (
                              <button
                                type="button"
                                onClick={onRegenerateLast}
                                className="inline-flex items-center gap-1.5 hover:text-white transition-colors cursor-pointer"
                              >
                                <RefreshCw className="h-3.5 w-3.5" />
                                <span>Regenerate</span>
                              </button>
                            )}
                          </div>
                        )}
                      </div>
                    )}
                  </article>
                );
              })}

              {error && (
                <div
                  role="alert"
                  className="rounded-xl border border-rose-500/35 bg-rose-500/10 px-4 py-3 text-sm text-rose-200"
                >
                  <span className="font-semibold text-rose-100">Request Error: </span>
                  {error}
                </div>
              )}

              <div ref={scrollAnchorRef} />
            </div>
          )}
        </div>
      </div>

      {/* Composer Bar */}
      <div className="shrink-0 border-t border-white/[0.07] bg-[#070B17]/85 backdrop-blur-xl px-4 sm:px-6 lg:px-10 py-3.5">
        <form onSubmit={handleSubmit} className="mx-auto max-w-4xl">
          <div className="rounded-2xl aura-glass p-2 sm:p-2.5 focus-within:border-blue-400/45 transition-colors">
            <textarea
              ref={textareaRef}
              rows={1}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Ask AURA anything — in English, Hindi, or Hinglish..."
              aria-label="Message AURA AI"
              className="w-full resize-none bg-transparent px-3 pt-1.5 pb-2 text-[15px] text-white placeholder:text-slate-500 focus:outline-none max-h-[180px]"
            />

            <div className="flex items-center justify-between gap-3 px-2 pt-1.5 border-t border-white/[0.06]">
              {/* Reasoning Depth Segmented Toggle */}
              <div
                className="inline-flex items-center rounded-lg bg-white/[0.04] p-0.5 border border-white/[0.07]"
                role="group"
                aria-label="Reasoning depth"
              >
                <button
                  type="button"
                  onClick={() => onChangeDepth('balanced')}
                  className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                    depth === 'balanced'
                      ? 'bg-blue-600/30 text-blue-100'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  Fast Clarity
                </button>
                <button
                  type="button"
                  onClick={() => onChangeDepth('deep')}
                  className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                    depth === 'deep'
                      ? 'bg-violet-600/35 text-violet-100'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  Deep Think
                </button>
              </div>

              <div className="flex items-center gap-2.5">
                <span className="hidden sm:inline text-[11px] text-slate-500">
                  Enter to send · Shift+Enter for new line
                </span>
                {isStreaming ? (
                  <button
                    type="button"
                    onClick={onStopStreaming}
                    aria-label="Stop response"
                    className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-rose-500/20 border border-rose-400/35 px-3.5 text-xs font-semibold text-rose-100 hover:bg-rose-500/30 transition-colors cursor-pointer"
                  >
                    <Square className="h-3.5 w-3.5 fill-current" />
                    <span>Stop</span>
                  </button>
                ) : (
                  <button
                    type="submit"
                    disabled={!input.trim()}
                    aria-label="Send message"
                    className="inline-flex h-10 w-10 items-center justify-center rounded-xl aura-gradient-bg text-white shadow-md shadow-blue-700/25 hover:brightness-110 disabled:opacity-40 disabled:cursor-not-allowed transition-all cursor-pointer"
                  >
                    <ArrowUp className="h-4 w-4" />
                  </button>
                )}
              </div>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
