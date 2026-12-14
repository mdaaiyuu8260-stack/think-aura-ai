import React, { useState } from 'react';
import { ArrowRight, Loader2, MessageSquare, Plus, Trash2, X } from 'lucide-react';
import type { SavedDecision } from '../types';
import { requestDecisionEvaluation } from '../lib/api';
import { formatRelativeTime, generateId } from '../lib/storage';

interface DecisionMakerViewProps {
  history: SavedDecision[];
  onSaveHistory: (item: SavedDecision) => void;
  onDeleteHistory: (id: string) => void;
  onSendToChat: (prompt: string, title?: string) => void;
}

const DEFAULT_CRITERIA = [
  'Long-Term Impact',
  'Effort & Speed',
  'Risk Control',
  'Personal Alignment',
];

export function DecisionMakerView({
  history,
  onSaveHistory,
  onDeleteHistory,
  onSendToChat,
}: DecisionMakerViewProps) {
  const [dilemma, setDilemma] = useState('');
  const [options, setOptions] = useState<string[]>(['', '']);
  const [criteria, setCriteria] = useState<string[]>(DEFAULT_CRITERIA);
  const [newCriterion, setNewCriterion] = useState('');
  const [selectedId, setSelectedId] = useState<string | null>(history[0]?.id ?? null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const activeItem = history.find((item) => item.id === selectedId) ?? history[0] ?? null;

  const updateOption = (index: number, value: string) => {
    setOptions((prev) => prev.map((item, idx) => (idx === index ? value : item)));
  };

  const addOption = () => {
    if (options.length < 5) {
      setOptions((prev) => [...prev, '']);
    }
  };

  const removeOption = (index: number) => {
    if (options.length > 2) {
      setOptions((prev) => prev.filter((_, idx) => idx !== index));
    }
  };

  const addCriterion = () => {
    const trimmed = newCriterion.trim();
    if (!trimmed || criteria.length >= 6 || criteria.includes(trimmed)) return;
    setCriteria((prev) => [...prev, trimmed]);
    setNewCriterion('');
  };

  const removeCriterion = (index: number) => {
    if (criteria.length > 1) {
      setCriteria((prev) => prev.filter((_, idx) => idx !== index));
    }
  };

  const loadSample = () => {
    setDilemma(
      'I have 12 hours a week outside work for the next 6 months. Should I build a micro-SaaS product, pursue a cloud architecture certification for a promotion, or freelance to save cash?'
    );
    setOptions([
      'Build & launch a focused micro-SaaS',
      'Earn cloud certification for promotion',
      'Take weekend freelance engineering clients',
    ]);
    setCriteria(DEFAULT_CRITERIA);
    setError(null);
  };

  const handleEvaluate = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = dilemma.trim();
    if (trimmed.length < 5 || isLoading) return;

    setError(null);
    setIsLoading(true);
    try {
      const cleanOptions = options.map((o) => o.trim()).filter(Boolean);
      const result = await requestDecisionEvaluation({
        dilemma: trimmed,
        options: cleanOptions,
        criteria,
      });
      const entry: SavedDecision = {
        id: generateId('decision'),
        dilemma: trimmed,
        options: cleanOptions,
        criteria,
        result,
        createdAt: Date.now(),
      };
      onSaveHistory(entry);
      setSelectedId(entry.id);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to evaluate decision.');
    } finally {
      setIsLoading(false);
    }
  };

  const riskToneClass = (level: string) => {
    if (level === 'Low') return 'text-emerald-300';
    if (level === 'High') return 'text-rose-300';
    return 'text-amber-300';
  };

  return (
    <div className="flex-1 overflow-y-auto px-4 sm:px-6 lg:px-10 py-6">
      <div className="mx-auto max-w-6xl space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div>
            <p className="text-xs font-medium text-blue-300/90">
              Decision Maker · Multi-Criteria & 10-10-10 Matrix
            </p>
            <h1 className="mt-1 font-display text-2xl sm:text-3xl font-bold text-white tracking-tight">
              Weigh options objectively and commit with clarity
            </h1>
          </div>
          <button
            type="button"
            onClick={loadSample}
            className="self-start sm:self-auto text-xs text-blue-300 hover:text-blue-200 underline underline-offset-4 cursor-pointer whitespace-nowrap"
          >
            Load example decision
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Decision Input Form */}
          <div className="lg:col-span-5 space-y-6">
            <form onSubmit={handleEvaluate} className="rounded-2xl aura-glass p-5 sm:p-6 space-y-5">
              <div>
                <label
                  htmlFor="decision-dilemma"
                  className="block text-sm font-medium text-slate-200 mb-2"
                >
                  Describe the decision
                </label>
                <textarea
                  id="decision-dilemma"
                  rows={4}
                  value={dilemma}
                  onChange={(e) => setDilemma(e.target.value)}
                  placeholder="What choice are you trying to make, and what constraints matter most?"
                  className="w-full rounded-xl bg-[#070B16]/85 border border-white/[0.1] px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-blue-500/60 focus:outline-none leading-relaxed"
                />
              </div>

              {/* Options */}
              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-slate-300">
                    Options to compare (optional — leave blank to auto-generate)
                  </span>
                  {options.length < 5 && (
                    <button
                      type="button"
                      onClick={addOption}
                      className="inline-flex items-center gap-1 text-xs text-blue-300 hover:text-blue-200 cursor-pointer whitespace-nowrap"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      <span>Add Option</span>
                    </button>
                  )}
                </div>

                {options.map((opt, idx) => (
                  <div key={idx} className="flex items-center gap-2">
                    <span className="font-mono text-xs text-slate-500 w-5 shrink-0 tabular-nums">
                      0{idx + 1}
                    </span>
                    <input
                      type="text"
                      value={opt}
                      onChange={(e) => updateOption(idx, e.target.value)}
                      placeholder={`Option ${idx + 1}`}
                      className="flex-1 rounded-xl bg-[#070B16]/85 border border-white/[0.1] px-3 py-2 text-sm text-white placeholder:text-slate-500 focus:border-blue-500/60 focus:outline-none"
                    />
                    {options.length > 2 && (
                      <button
                        type="button"
                        onClick={() => removeOption(idx)}
                        aria-label={`Remove option ${idx + 1}`}
                        className="p-2 rounded-lg text-slate-500 hover:text-rose-300 hover:bg-rose-500/10"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                ))}
              </div>

              {/* Evaluation Criteria */}
              <div className="space-y-2.5 pt-2 border-t border-white/[0.07]">
                <span className="block text-xs font-medium text-slate-300">
                  Priorities & Evaluation Criteria
                </span>
                <div className="divide-y divide-white/[0.06]">
                  {criteria.map((criterion, idx) => (
                    <div key={criterion} className="flex items-center justify-between py-1.5 text-sm">
                      <span className="text-slate-200">{criterion}</span>
                      {criteria.length > 1 && (
                        <button
                          type="button"
                          onClick={() => removeCriterion(idx)}
                          aria-label={`Remove criterion ${criterion}`}
                          className="p-1 text-slate-500 hover:text-rose-300 cursor-pointer"
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  ))}
                </div>

                {criteria.length < 6 && (
                  <div className="flex items-center gap-2 pt-1">
                    <input
                      type="text"
                      value={newCriterion}
                      onChange={(e) => setNewCriterion(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          addCriterion();
                        }
                      }}
                      placeholder="Add custom priority (e.g., Financial Upside)"
                      className="flex-1 rounded-lg bg-[#070B16]/85 border border-white/[0.1] px-3 py-1.5 text-xs text-white placeholder:text-slate-500 focus:border-blue-500/60 focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={addCriterion}
                      className="rounded-lg border border-white/[0.12] px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-white/[0.06] cursor-pointer whitespace-nowrap"
                    >
                      Add
                    </button>
                  </div>
                )}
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
                disabled={isLoading || dilemma.trim().length < 5}
                className="w-full inline-flex items-center justify-center gap-2 rounded-xl aura-gradient-bg px-4 py-2.5 text-sm font-semibold text-white shadow-md shadow-blue-700/25 hover:brightness-110 disabled:opacity-45 disabled:cursor-not-allowed transition-all cursor-pointer"
              >
                {isLoading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>Evaluating Trade-offs...</span>
                  </>
                ) : (
                  <>
                    <span>Evaluate Decision</span>
                    <ArrowRight className="h-4 w-4" />
                  </>
                )}
              </button>
            </form>

            {/* Saved Decisions */}
            {history.length > 0 && (
              <div className="rounded-2xl aura-glass-subtle p-5">
                <p className="text-xs font-medium text-slate-400 mb-3">
                  Saved Decisions · <span className="font-mono tabular-nums">{history.length}</span>
                </p>
                <div className="divide-y divide-white/[0.06]">
                  {history.map((item) => {
                    const isCurrent = activeItem?.id === item.id;
                    return (
                      <div
                        key={item.id}
                        onClick={() => setSelectedId(item.id)}
                        className="flex items-start justify-between gap-3 py-3 first:pt-1 last:pb-1 cursor-pointer"
                      >
                        <div className="min-w-0 flex-1">
                          <p
                            className={`text-sm truncate ${
                              isCurrent ? 'font-semibold text-blue-200' : 'text-slate-300'
                            }`}
                          >
                            {item.result.recommendedOption}
                          </p>
                          <p className="mt-0.5 text-xs text-slate-500 truncate">
                            {item.dilemma}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onDeleteHistory(item.id);
                          }}
                          aria-label="Delete decision"
                          className="p-1.5 rounded-md text-slate-500 hover:text-rose-300 hover:bg-rose-500/10 shrink-0"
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

          {/* Decision Evaluation Output */}
          <div className="lg:col-span-7">
            {isLoading ? (
              <div className="rounded-2xl aura-glass p-6 sm:p-8 space-y-5 animate-pulse">
                <div className="h-4 w-40 rounded bg-white/10" />
                <div className="h-8 w-3/4 rounded bg-white/10" />
                <div className="h-36 w-full rounded bg-white/[0.06]" />
                <div className="h-32 w-full rounded bg-white/[0.06]" />
              </div>
            ) : activeItem ? (
              <div className="rounded-2xl aura-glass p-6 sm:p-8 space-y-7">
                {/* Executive Verdict */}
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-6 border-b border-white/[0.08]">
                  <div className="space-y-2">
                    <p className="text-xs text-slate-400">
                      Recommended Path ·{' '}
                      <span className="text-blue-300">{activeItem.result.confidenceNote}</span> ·{' '}
                      <span className="font-mono tabular-nums">
                        {formatRelativeTime(activeItem.createdAt)}
                      </span>
                    </p>
                    <h2 className="font-display text-2xl font-bold text-white">
                      {activeItem.result.recommendedOption}
                    </h2>
                    <p className="text-sm text-slate-300 leading-relaxed pt-1">
                      {activeItem.result.executiveVerdict}
                    </p>
                    <p className="text-xs text-slate-400 pt-1">
                      <span className="font-semibold text-slate-200">Core Trade-off: </span>
                      {activeItem.result.coreTradeoff}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      onSendToChat(
                        `Help me pressure-test this decision.\n\nDilemma: ${activeItem.dilemma}\nRecommended option: ${activeItem.result.recommendedOption}\nCore trade-off: ${activeItem.result.coreTradeoff}\n\nWhat could go wrong and how should I plan the transition?`,
                        `Decision: ${activeItem.result.recommendedOption}`
                      )
                    }
                    className="inline-flex items-center gap-2 rounded-xl border border-blue-400/30 bg-blue-500/15 px-3.5 py-2 text-xs font-semibold text-blue-100 hover:bg-blue-500/25 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <MessageSquare className="h-3.5 w-3.5" />
                    <span>Discuss in Chat</span>
                  </button>
                </div>

                {/* Comparison Matrix Table */}
                <div className="space-y-3">
                  <h3 className="text-xs font-semibold tracking-wide text-slate-400">
                    Option Scoring Matrix (1–10 scale)
                  </h3>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse text-sm">
                      <thead>
                        <tr className="border-b border-white/[0.1] text-xs text-slate-400">
                          <th className="py-2.5 pr-4 font-medium">Option</th>
                          <th className="py-2.5 px-3 font-medium text-right">Score</th>
                          <th className="py-2.5 px-3 font-medium">Risk</th>
                          {activeItem.result.optionsEvaluation[0]?.criteriaScores.map((cs) => (
                            <th
                              key={cs.criterion}
                              className="py-2.5 px-3 font-medium text-right whitespace-nowrap"
                            >
                              {cs.criterion}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-white/[0.06]">
                        {activeItem.result.optionsEvaluation.map((opt) => {
                          const isTop =
                            opt.option.toLowerCase() ===
                            activeItem.result.recommendedOption.toLowerCase();
                          return (
                            <tr
                              key={opt.option}
                              className={isTop ? 'bg-blue-500/[0.08]' : 'hover:bg-white/[0.02]'}
                            >
                              <td className="py-3 pr-4 font-medium text-white">{opt.option}</td>
                              <td className="py-3 px-3 text-right font-mono font-semibold text-blue-300 tabular-nums">
                                {opt.overallScore.toFixed(1)}
                              </td>
                              <td
                                className={`py-3 px-3 text-xs font-medium whitespace-nowrap ${riskToneClass(
                                  opt.riskLevel
                                )}`}
                              >
                                {opt.riskLevel} Risk
                              </td>
                              {opt.criteriaScores.map((cs) => (
                                <td
                                  key={cs.criterion}
                                  className="py-3 px-3 text-right font-mono text-slate-300 tabular-nums"
                                >
                                  {cs.score}
                                </td>
                              ))}
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* Option Details */}
                <div className="divide-y divide-white/[0.08] border-t border-white/[0.08]">
                  {activeItem.result.optionsEvaluation.map((opt, idx) => (
                    <div key={opt.option} className="py-5 space-y-3">
                      <div className="flex items-baseline justify-between gap-3">
                        <h4 className="font-display text-base font-semibold text-white">
                          <span className="font-mono text-xs text-blue-400 mr-2 tabular-nums">
                            0{idx + 1}.
                          </span>
                          {opt.option}
                        </h4>
                        <span className="font-mono text-xs text-slate-400 tabular-nums">
                          {opt.overallScore.toFixed(1)} / 10
                        </span>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
                        <div>
                          <p className="text-xs font-medium text-emerald-300 mb-1.5">Strengths</p>
                          <ul className="space-y-1 text-slate-300 list-disc pl-4">
                            {opt.pros.map((pro, i) => (
                              <li key={i}>{pro}</li>
                            ))}
                          </ul>
                        </div>
                        <div>
                          <p className="text-xs font-medium text-rose-300 mb-1.5">Risks & Friction</p>
                          <ul className="space-y-1 text-slate-300 list-disc pl-4">
                            {opt.cons.map((con, i) => (
                              <li key={i}>{con}</li>
                            ))}
                          </ul>
                        </div>
                      </div>

                      <p className="text-xs text-slate-400">
                        <span className="font-semibold text-slate-200">Choose this if: </span>
                        {opt.bestIf}
                      </p>
                    </div>
                  ))}
                </div>

                {/* 10-10-10 Regret Check */}
                <div className="pt-4 border-t border-white/[0.08] space-y-3">
                  <h3 className="text-xs font-semibold tracking-wide text-slate-400">
                    10-10-10 Time Horizon Check
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-5 text-sm">
                    <div>
                      <p className="font-mono text-xs text-blue-300 mb-1">In 10 Days</p>
                      <p className="text-slate-300 leading-relaxed">
                        {activeItem.result.regretCheck.inTenDays}
                      </p>
                    </div>
                    <div>
                      <p className="font-mono text-xs text-indigo-300 mb-1">In 10 Months</p>
                      <p className="text-slate-300 leading-relaxed">
                        {activeItem.result.regretCheck.inTenMonths}
                      </p>
                    </div>
                    <div>
                      <p className="font-mono text-xs text-violet-300 mb-1">In 10 Years</p>
                      <p className="text-slate-300 leading-relaxed">
                        {activeItem.result.regretCheck.inTenYears}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Low-cost Experiment */}
                <div className="pt-5 border-t border-white/[0.08]">
                  <h3 className="text-xs font-semibold tracking-wide text-violet-300 mb-1.5">
                    48-Hour Low-Cost Validation Experiment
                  </h3>
                  <p className="text-[15px] text-white leading-relaxed">
                    {activeItem.result.lowCostExperiment}
                  </p>
                </div>
              </div>
            ) : (
              <div className="rounded-2xl aura-glass-subtle p-10 text-center space-y-3">
                <h2 className="font-display text-lg font-semibold text-white">
                  Compare choices without second-guessing
                </h2>
                <p className="text-sm text-slate-400 max-w-md mx-auto leading-relaxed">
                  Describe your decision and optional paths on the left. AURA will score each option
                  against your criteria, surface real trade-offs, and suggest a fast validation test.
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
