import React, { useState } from 'react';
import { ArrowRight, Loader2, MessageSquare, Trash2 } from 'lucide-react';
import type { SavedThoughtAnalysis } from '../types';
import { requestThoughtAnalysis } from '../lib/api';
import { formatRelativeTime, generateId } from '../lib/storage';

interface ThoughtAnalyzerViewProps {
  history: SavedThoughtAnalysis[];
  onSaveHistory: (item: SavedThoughtAnalysis) => void;
  onDeleteHistory: (id: string) => void;
  onSendToChat: (prompt: string, title?: string) => void;
}

const SAMPLE_THOUGHTS = [
  {
    label: 'Career Overwhelm',
    thought:
      'I feel like I am falling behind everyone my age. I started learning two new skills this month, quit halfway through one, and now I am anxious that even if I finish a portfolio nobody will notice.',
    context: 'Mid-year career transition',
  },
  {
    label: 'Startup Idea Doubt',
    thought:
      'I have been sitting on a product idea for 6 months because big companies already exist in this space. Every time I open my laptop to build, I think it is pointless unless it is completely original.',
    context: 'Side project planning',
  },
];

export function ThoughtAnalyzerView({
  history,
  onSaveHistory,
  onDeleteHistory,
  onSendToChat,
}: ThoughtAnalyzerViewProps) {
  const [thought, setThought] = useState('');
  const [context, setContext] = useState('');
  const [selectedId, setSelectedId] = useState<string | null>(history[0]?.id ?? null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const activeItem = history.find((item) => item.id === selectedId) ?? history[0] ?? null;

  const handleAnalyze = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = thought.trim();
    if (trimmed.length < 5 || isLoading) return;

    setError(null);
    setIsLoading(true);
    try {
      const result = await requestThoughtAnalysis({
        thought: trimmed,
        context: context.trim() || undefined,
      });
      const entry: SavedThoughtAnalysis = {
        id: generateId('thought'),
        input: trimmed,
        context: context.trim(),
        result,
        createdAt: Date.now(),
      };
      onSaveHistory(entry);
      setSelectedId(entry.id);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to analyze thought.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleLoadSample = (sample: (typeof SAMPLE_THOUGHTS)[number]) => {
    setThought(sample.thought);
    setContext(sample.context);
    setError(null);
  };

  return (
    <div className="flex-1 overflow-y-auto px-4 sm:px-6 lg:px-10 py-6">
      <div className="mx-auto max-w-6xl space-y-6">
        {/* Section Header */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div>
            <p className="text-xs font-medium text-blue-300/90">
              Thought Analyzer · First-Principles Clarity
            </p>
            <h1 className="mt-1 font-display text-2xl sm:text-3xl font-bold text-white tracking-tight">
              Turn mental noise into structured clarity
            </h1>
          </div>
          <div className="flex items-center gap-3 text-xs text-slate-400">
            <span>Try an example:</span>
            {SAMPLE_THOUGHTS.map((s) => (
              <button
                key={s.label}
                type="button"
                onClick={() => handleLoadSample(s)}
                className="text-blue-300 hover:text-blue-200 underline underline-offset-4 cursor-pointer whitespace-nowrap"
              >
                {s.label}
              </button>
            ))}
          </div>
        </div>

        {/* Main 12-Col Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Input & Past Analyses */}
          <div className="lg:col-span-5 space-y-6">
            <form onSubmit={handleAnalyze} className="rounded-2xl aura-glass p-5 sm:p-6 space-y-4">
              <div>
                <label
                  htmlFor="thought-input"
                  className="block text-sm font-medium text-slate-200 mb-2"
                >
                  What is on your mind?
                </label>
                <textarea
                  id="thought-input"
                  rows={6}
                  value={thought}
                  onChange={(e) => setThought(e.target.value)}
                  placeholder="Write freely — a tangled dilemma, recurring worry, half-formed idea, or frustration..."
                  className="w-full rounded-xl bg-[#070B16]/85 border border-white/[0.1] px-3.5 py-3 text-sm text-white placeholder:text-slate-500 focus:border-blue-500/60 focus:outline-none leading-relaxed resize-y"
                />
              </div>

              <div>
                <label
                  htmlFor="thought-context"
                  className="block text-xs font-medium text-slate-400 mb-1.5"
                >
                  Context or situation (optional)
                </label>
                <input
                  id="thought-context"
                  type="text"
                  value={context}
                  onChange={(e) => setContext(e.target.value)}
                  placeholder="e.g., Preparing for exams, leading a new team..."
                  className="w-full rounded-xl bg-[#070B16]/85 border border-white/[0.1] px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-blue-500/60 focus:outline-none"
                />
              </div>

              {error && (
                <div
                  role="alert"
                  className="rounded-xl border border-rose-500/35 bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-200"
                >
                  {error}
                </div>
              )}

              <button
                type="submit"
                disabled={isLoading || thought.trim().length < 5}
                className="w-full inline-flex items-center justify-center gap-2 rounded-xl aura-gradient-bg px-4 py-2.5 text-sm font-semibold text-white shadow-md shadow-blue-700/25 hover:brightness-110 disabled:opacity-45 disabled:cursor-not-allowed transition-all cursor-pointer"
              >
                {isLoading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>Analyzing Thought...</span>
                  </>
                ) : (
                  <>
                    <span>Analyze Thought</span>
                    <ArrowRight className="h-4 w-4" />
                  </>
                )}
              </button>
            </form>

            {/* Saved History */}
            {history.length > 0 && (
              <div className="rounded-2xl aura-glass-subtle p-5">
                <p className="text-xs font-medium text-slate-400 mb-3">
                  Recent Analyses · <span className="font-mono tabular-nums">{history.length}</span>
                </p>
                <div className="divide-y divide-white/[0.06]">
                  {history.map((item) => {
                    const isCurrent = activeItem?.id === item.id;
                    return (
                      <div
                        key={item.id}
                        onClick={() => setSelectedId(item.id)}
                        className={`group flex items-start justify-between gap-3 py-3 first:pt-1 last:pb-1 cursor-pointer transition-colors ${
                          isCurrent ? 'text-white' : 'text-slate-400 hover:text-slate-200'
                        }`}
                      >
                        <div className="min-w-0 flex-1">
                          <p
                            className={`text-sm truncate ${
                              isCurrent ? 'font-semibold text-blue-200' : 'font-medium'
                            }`}
                          >
                            {item.result.summary}
                          </p>
                          <p className="mt-0.5 text-xs text-slate-500">
                            {item.result.emotionalTone} ·{' '}
                            <span className="font-mono tabular-nums">
                              {formatRelativeTime(item.createdAt)}
                            </span>
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onDeleteHistory(item.id);
                          }}
                          aria-label="Delete saved analysis"
                          className="p-1.5 rounded-md text-slate-500 hover:text-rose-300 hover:bg-rose-500/10 transition-colors shrink-0"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {/* Clarity Breakdown Output */}
          <div className="lg:col-span-7">
            {isLoading ? (
              <div className="rounded-2xl aura-glass p-6 sm:p-8 space-y-5 animate-pulse">
                <div className="h-4 w-32 rounded bg-white/10" />
                <div className="h-7 w-4/5 rounded bg-white/10" />
                <div className="h-20 w-full rounded bg-white/[0.06]" />
                <div className="h-28 w-full rounded bg-white/[0.06]" />
                <div className="h-24 w-full rounded bg-white/[0.06]" />
              </div>
            ) : activeItem ? (
              <div className="rounded-2xl aura-glass p-6 sm:p-8 space-y-7">
                {/* Summary */}
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-6 border-b border-white/[0.08]">
                  <div className="space-y-2">
                    <p className="text-xs text-slate-400">
                      Undercurrent: <span className="text-blue-300 font-medium">{activeItem.result.emotionalTone}</span>
                      {' · '}
                      <span className="font-mono tabular-nums">
                        {formatRelativeTime(activeItem.createdAt)}
                      </span>
                    </p>
                    <h2 className="font-display text-xl sm:text-2xl font-bold text-white leading-snug">
                      {activeItem.result.summary}
                    </h2>
                    <p className="text-sm text-slate-300 leading-relaxed pt-1">
                      {activeItem.result.clarityDiagnosis}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      onSendToChat(
                        `Let's continue exploring this thought analysis.\n\nOriginal thought: "${activeItem.input}"\n\nCore summary: ${activeItem.result.summary}\nDiagnosis: ${activeItem.result.clarityDiagnosis}\n\nHelp me work through the top clarity question: ${activeItem.result.clarityQuestions[0] ?? ''}`,
                        activeItem.result.summary
                      )
                    }
                    className="inline-flex items-center gap-2 rounded-xl border border-blue-400/30 bg-blue-500/15 px-3.5 py-2 text-xs font-semibold text-blue-100 hover:bg-blue-500/25 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <MessageSquare className="h-3.5 w-3.5" />
                    <span>Explore in Chat</span>
                  </button>
                </div>

                {/* Core Themes */}
                <div>
                  <h3 className="text-xs font-semibold tracking-wide text-slate-400 mb-2">
                    Core Themes
                  </h3>
                  <p className="text-sm text-slate-200 leading-relaxed">
                    {activeItem.result.keyThemes.join('  ·  ')}
                  </p>
                </div>

                {/* Cognitive Patterns & Reframes */}
                <div className="space-y-4">
                  <h3 className="text-xs font-semibold tracking-wide text-slate-400">
                    Hidden Patterns & Objective Reframes
                  </h3>
                  <div className="divide-y divide-white/[0.07]">
                    {activeItem.result.cognitivePatterns.map((cp, index) => (
                      <div key={`${cp.pattern}-${index}`} className="py-4 first:pt-0 last:pb-0 space-y-1.5">
                        <p className="font-display text-base font-semibold text-white">
                          <span className="font-mono text-xs text-blue-400 mr-2 tabular-nums">
                            0{index + 1}.
                          </span>
                          {cp.pattern}
                        </p>
                        <p className="text-sm text-slate-400 leading-relaxed">{cp.explanation}</p>
                        <p className="text-sm text-blue-200/95 leading-relaxed pt-1">
                          <span className="font-semibold text-blue-300">Reframe: </span>
                          {cp.reframe}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Blind Spots & Socratic Questions */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-2 border-t border-white/[0.08]">
                  <div className="space-y-2.5">
                    <h3 className="text-xs font-semibold tracking-wide text-slate-400">
                      Potential Blind Spots
                    </h3>
                    <ul className="space-y-2 text-sm text-slate-300 leading-relaxed list-disc pl-4">
                      {activeItem.result.blindSpots.map((spot, idx) => (
                        <li key={idx}>{spot}</li>
                      ))}
                    </ul>
                  </div>

                  <div className="space-y-2.5">
                    <h3 className="text-xs font-semibold tracking-wide text-slate-400">
                      Questions to Unlock Clarity
                    </h3>
                    <div className="space-y-2">
                      {activeItem.result.clarityQuestions.map((q, idx) => (
                        <button
                          key={idx}
                          type="button"
                          onClick={() =>
                            onSendToChat(
                              `Based on my thought ("${activeItem.input}"), help me answer this clarity question honestly: ${q}`,
                              q
                            )
                          }
                          className="w-full text-left group flex items-start justify-between gap-2 py-1.5 text-sm text-slate-200 hover:text-blue-300 transition-colors cursor-pointer"
                        >
                          <span className="leading-snug">{q}</span>
                          <ArrowRight className="h-3.5 w-3.5 shrink-0 mt-1 text-slate-500 group-hover:text-blue-300" />
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Immediate Next Step */}
                <div className="pt-5 border-t border-white/[0.08]">
                  <h3 className="text-xs font-semibold tracking-wide text-violet-300 mb-1.5">
                    Immediate 10-Minute Next Step
                  </h3>
                  <p className="text-[15px] font-medium text-white leading-relaxed">
                    {activeItem.result.immediateNextStep}
                  </p>
                </div>
              </div>
            ) : (
              <div className="rounded-2xl aura-glass-subtle p-10 text-center space-y-3">
                <h2 className="font-display text-lg font-semibold text-white">
                  Ready to untangle a thought
                </h2>
                <p className="text-sm text-slate-400 max-w-md mx-auto leading-relaxed">
                  Enter whatever is looping in your mind on the left. AURA will surface core themes,
                  spot cognitive assumptions, highlight blind spots, and suggest one clear next step.
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
