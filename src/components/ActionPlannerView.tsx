import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  Check,
  Loader2,
  MessageSquare,
  Trash2,
} from 'lucide-react';
import type { SavedActionPlan } from '../types';
import { requestActionPlan } from '../lib/api';
import { formatRelativeTime, generateId } from '../lib/storage';

interface ActionPlannerViewProps {
  history: SavedActionPlan[];
  onSaveHistory: (item: SavedActionPlan) => void;
  onUpdatePlan: (updated: SavedActionPlan) => void;
  onDeleteHistory: (id: string) => void;
  onSendToChat: (prompt: string, title?: string) => void;
}

const TIMEFRAMES = ['Today', '7 Days', '30 Days', '90 Days'];
const CAPACITIES = ['30 min / day', '1–2 hrs / day', '3–4 hrs / day', 'Full-time'];

export function ActionPlannerView({
  history,
  onSaveHistory,
  onUpdatePlan,
  onDeleteHistory,
  onSendToChat,
}: ActionPlannerViewProps) {
  const [goal, setGoal] = useState('');
  const [timeframe, setTimeframe] = useState('30 Days');
  const [dailyCapacity, setDailyCapacity] = useState('1–2 hrs / day');
  const [constraints, setConstraints] = useState('');
  const [selectedId, setSelectedId] = useState<string | null>(history[0]?.id ?? null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const activePlan = history.find((item) => item.id === selectedId) ?? history[0] ?? null;

  const progressStats = useMemo(() => {
    if (!activePlan) return { total: 0, done: 0, pct: 0 };
    let total = 0;
    let done = 0;
    for (const phase of activePlan.result.milestones) {
      for (const t of phase.tasks) {
        total += 1;
        if (t.completed) done += 1;
      }
    }
    return {
      total,
      done,
      pct: total > 0 ? Math.round((done / total) * 100) : 0,
    };
  }, [activePlan]);

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = goal.trim();
    if (trimmed.length < 4 || isLoading) return;

    setError(null);
    setIsLoading(true);
    try {
      const result = await requestActionPlan({
        goal: trimmed,
        timeframe,
        dailyCapacity,
        constraints: constraints.trim() || undefined,
      });

      const normalizedMilestones = result.milestones.map((m, mIdx) => ({
        ...m,
        tasks: m.tasks.map((t, tIdx) => ({
          ...t,
          id: t.id || `task_${mIdx}_${tIdx}`,
          completed: false,
        })),
      }));

      const entry: SavedActionPlan = {
        id: generateId('plan'),
        goal: trimmed,
        timeframe,
        dailyCapacity,
        result: { ...result, milestones: normalizedMilestones },
        createdAt: Date.now(),
      };
      onSaveHistory(entry);
      setSelectedId(entry.id);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to create action plan.');
    } finally {
      setIsLoading(false);
    }
  };

  const toggleTask = (phaseIdx: number, taskId: string) => {
    if (!activePlan) return;
    const updated: SavedActionPlan = {
      ...activePlan,
      result: {
        ...activePlan.result,
        milestones: activePlan.result.milestones.map((phase, idx) =>
          idx !== phaseIdx
            ? phase
            : {
                ...phase,
                tasks: phase.tasks.map((t) =>
                  t.id === taskId ? { ...t, completed: !t.completed } : t
                ),
              }
        ),
      },
    };
    onUpdatePlan(updated);
  };

  const loadSample = () => {
    setGoal('Prepare for Data Structures & Algorithms interviews and complete 60 key problems');
    setTimeframe('30 Days');
    setDailyCapacity('1–2 hrs / day');
    setConstraints('Working full-time weekdays; more flexible on weekends');
    setError(null);
  };

  const priorityTone = (priority: string) => {
    if (priority === 'High') return 'text-rose-300';
    if (priority === 'Low') return 'text-slate-400';
    return 'text-amber-300';
  };

  return (
    <div className="flex-1 overflow-y-auto px-4 sm:px-6 lg:px-10 py-6">
      <div className="mx-auto max-w-6xl space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div>
            <p className="text-xs font-medium text-blue-300/90">
              Action Planner · Interactive Execution Roadmap
            </p>
            <h1 className="mt-1 font-display text-2xl sm:text-3xl font-bold text-white tracking-tight">
              Convert ambitious goals into daily momentum
            </h1>
          </div>
          <button
            type="button"
            onClick={loadSample}
            className="self-start sm:self-auto text-xs text-blue-300 hover:text-blue-200 underline underline-offset-4 cursor-pointer whitespace-nowrap"
          >
            Load example goal
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Plan Builder */}
          <div className="lg:col-span-5 space-y-6">
            <form onSubmit={handleGenerate} className="rounded-2xl aura-glass p-5 sm:p-6 space-y-5">
              <div>
                <label
                  htmlFor="plan-goal"
                  className="block text-sm font-medium text-slate-200 mb-2"
                >
                  What goal do you want to achieve?
                </label>
                <textarea
                  id="plan-goal"
                  rows={4}
                  value={goal}
                  onChange={(e) => setGoal(e.target.value)}
                  placeholder="e.g., Launch my freelance design portfolio, score 95% in board exams, ship my web app..."
                  className="w-full rounded-xl bg-[#070B16]/85 border border-white/[0.1] px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-blue-500/60 focus:outline-none leading-relaxed"
                />
              </div>

              {/* Timeframe Segmented Buttons */}
              <div>
                <span className="block text-xs font-medium text-slate-300 mb-2">
                  Target Timeframe
                </span>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                  {TIMEFRAMES.map((tf) => (
                    <button
                      key={tf}
                      type="button"
                      onClick={() => setTimeframe(tf)}
                      className={`rounded-lg px-2.5 py-2 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                        timeframe === tf
                          ? 'bg-blue-600/30 text-blue-100 border border-blue-400/35'
                          : 'bg-white/[0.04] text-slate-400 border border-white/[0.07] hover:text-white'
                      }`}
                    >
                      {tf}
                    </button>
                  ))}
                </div>
              </div>

              {/* Daily Capacity Segmented Buttons */}
              <div>
                <span className="block text-xs font-medium text-slate-300 mb-2">
                  Available Daily Time
                </span>
                <div className="grid grid-cols-2 gap-1.5">
                  {CAPACITIES.map((cap) => (
                    <button
                      key={cap}
                      type="button"
                      onClick={() => setDailyCapacity(cap)}
                      className={`rounded-lg px-2.5 py-2 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                        dailyCapacity === cap
                          ? 'bg-violet-600/30 text-violet-100 border border-violet-400/35'
                          : 'bg-white/[0.04] text-slate-400 border border-white/[0.07] hover:text-white'
                      }`}
                    >
                      {cap}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label
                  htmlFor="plan-constraints"
                  className="block text-xs font-medium text-slate-400 mb-1.5"
                >
                  Constraints or current starting point (optional)
                </label>
                <input
                  id="plan-constraints"
                  type="text"
                  value={constraints}
                  onChange={(e) => setConstraints(e.target.value)}
                  placeholder="e.g., Zero budget, beginner level, weekends free..."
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
                disabled={isLoading || goal.trim().length < 4}
                className="w-full inline-flex items-center justify-center gap-2 rounded-xl aura-gradient-bg px-4 py-2.5 text-sm font-semibold text-white shadow-md shadow-blue-700/25 hover:brightness-110 disabled:opacity-45 disabled:cursor-not-allowed transition-all cursor-pointer"
              >
                {isLoading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>Building Action Roadmap...</span>
                  </>
                ) : (
                  <>
                    <span>Build Action Plan</span>
                    <ArrowRight className="h-4 w-4" />
                  </>
                )}
              </button>
            </form>

            {/* Saved Plans */}
            {history.length > 0 && (
              <div className="rounded-2xl aura-glass-subtle p-5">
                <p className="text-xs font-medium text-slate-400 mb-3">
                  Saved Action Plans · <span className="font-mono tabular-nums">{history.length}</span>
                </p>
                <div className="divide-y divide-white/[0.06]">
                  {history.map((plan) => {
                    const isCurrent = activePlan?.id === plan.id;
                    const total = plan.result.milestones.reduce((acc, m) => acc + m.tasks.length, 0);
                    const done = plan.result.milestones.reduce(
                      (acc, m) => acc + m.tasks.filter((t) => t.completed).length,
                      0
                    );
                    return (
                      <div
                        key={plan.id}
                        onClick={() => setSelectedId(plan.id)}
                        className="flex items-start justify-between gap-3 py-3 first:pt-1 last:pb-1 cursor-pointer"
                      >
                        <div className="min-w-0 flex-1">
                          <p
                            className={`text-sm truncate ${
                              isCurrent ? 'font-semibold text-blue-200' : 'text-slate-300'
                            }`}
                          >
                            {plan.result.goalTitle}
                          </p>
                          <p className="mt-0.5 text-xs text-slate-500 font-mono tabular-nums">
                            {done}/{total} done · {plan.timeframe} · {formatRelativeTime(plan.createdAt)}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onDeleteHistory(plan.id);
                          }}
                          aria-label="Delete action plan"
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

          {/* Interactive Roadmap Output */}
          <div className="lg:col-span-7">
            {isLoading ? (
              <div className="rounded-2xl aura-glass p-6 sm:p-8 space-y-5 animate-pulse">
                <div className="h-4 w-36 rounded bg-white/10" />
                <div className="h-8 w-3/4 rounded bg-white/10" />
                <div className="h-24 w-full rounded bg-white/[0.06]" />
                <div className="h-40 w-full rounded bg-white/[0.06]" />
              </div>
            ) : activePlan ? (
              <div className="rounded-2xl aura-glass p-6 sm:p-8 space-y-7">
                {/* Plan Header + Progress */}
                <div className="space-y-4 pb-6 border-b border-white/[0.08]">
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                    <div className="space-y-1.5">
                      <p className="text-xs text-slate-400">
                        {activePlan.timeframe} · {activePlan.dailyCapacity} ·{' '}
                        <span className="font-mono tabular-nums">
                          {formatRelativeTime(activePlan.createdAt)}
                        </span>
                      </p>
                      <h2 className="font-display text-2xl font-bold text-white">
                        {activePlan.result.goalTitle}
                      </h2>
                      <p className="text-sm text-slate-300 leading-relaxed pt-1">
                        {activePlan.result.strategyOverview}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        onSendToChat(
                          `Act as my execution coach for this action plan.\n\nGoal: ${activePlan.result.goalTitle}\nTimeframe: ${activePlan.timeframe}\nCurrent progress: ${progressStats.done}/${progressStats.total} tasks completed.\n\nHelp me schedule my exact tasks for today and remove friction.`,
                          `Coach: ${activePlan.result.goalTitle}`
                        )
                      }
                      className="inline-flex items-center gap-2 rounded-xl border border-blue-400/30 bg-blue-500/15 px-3.5 py-2 text-xs font-semibold text-blue-100 hover:bg-blue-500/25 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <MessageSquare className="h-3.5 w-3.5" />
                      <span>Coach in Chat</span>
                    </button>
                  </div>

                  {/* Interactive Completion Progress Bar */}
                  <div className="space-y-1.5 pt-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-slate-400">Execution Progress</span>
                      <span className="font-mono text-blue-300 font-semibold tabular-nums">
                        {progressStats.done} / {progressStats.total} tasks ({progressStats.pct}%)
                      </span>
                    </div>
                    <div className="h-2 w-full rounded-full bg-white/[0.08] overflow-hidden">
                      <div
                        className="h-full aura-gradient-bg transition-all duration-300"
                        style={{ width: `${progressStats.pct}%` }}
                      />
                    </div>
                  </div>
                </div>

                {/* Phases & Checkable Tasks */}
                <div className="space-y-6">
                  {activePlan.result.milestones.map((phase, pIdx) => (
                    <section key={phase.phaseTitle} className="space-y-3">
                      <div className="flex flex-wrap items-baseline justify-between gap-2">
                        <h3 className="font-display text-lg font-semibold text-white">
                          <span className="font-mono text-xs text-blue-400 mr-2 tabular-nums">
                            0{pIdx + 1}.
                          </span>
                          {phase.phaseTitle}
                        </h3>
                        <span className="font-mono text-xs text-slate-400 tabular-nums">
                          {phase.timeframe}
                        </span>
                      </div>
                      <p className="text-xs text-slate-400 leading-relaxed">{phase.objective}</p>

                      <div className="divide-y divide-white/[0.06] border-t border-white/[0.07]">
                        {phase.tasks.map((task) => (
                          <label
                            key={task.id}
                            className="flex items-start gap-3.5 py-3.5 cursor-pointer group"
                          >
                            <button
                              type="button"
                              role="checkbox"
                              aria-checked={Boolean(task.completed)}
                              onClick={() => toggleTask(pIdx, task.id)}
                              className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition-colors cursor-pointer ${
                                task.completed
                                  ? 'aura-gradient-bg border-transparent text-white'
                                  : 'border-slate-600 bg-transparent hover:border-blue-400'
                              }`}
                            >
                              {task.completed && <Check className="h-3.5 w-3.5" />}
                            </button>
                            <div className="min-w-0 flex-1 space-y-1">
                              <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
                                <span
                                  className={`text-sm font-medium leading-snug ${
                                    task.completed ? 'line-through text-slate-500' : 'text-slate-100'
                                  }`}
                                >
                                  {task.title}
                                </span>
                                <span className="text-xs font-mono tabular-nums text-slate-400 shrink-0">
                                  {task.estimate} ·{' '}
                                  <span className={priorityTone(task.priority)}>
                                    {task.priority}
                                  </span>
                                </span>
                              </div>
                              {task.tip && (
                                <p className="text-xs text-slate-400 leading-relaxed">
                                  {task.tip}
                                </p>
                              )}
                            </div>
                          </label>
                        ))}
                      </div>
                    </section>
                  ))}
                </div>

                {/* Blockers & Daily Habit */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-5 border-t border-white/[0.08]">
                  <div className="space-y-2.5">
                    <h3 className="text-xs font-semibold tracking-wide text-slate-400">
                      Likely Blockers & Safeguards
                    </h3>
                    <div className="space-y-3 text-sm">
                      {activePlan.result.potentialBlockers.map((b, i) => (
                        <div key={i} className="space-y-0.5">
                          <p className="font-medium text-slate-200">{b.blocker}</p>
                          <p className="text-xs text-slate-400 leading-relaxed">{b.mitigation}</p>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-2">
                    <h3 className="text-xs font-semibold tracking-wide text-violet-300">
                      Daily Anchor Habit
                    </h3>
                    <p className="text-sm text-white leading-relaxed">
                      {activePlan.result.dailyAnchorHabit}
                    </p>
                  </div>
                </div>
              </div>
            ) : (
              <div className="rounded-2xl aura-glass-subtle p-10 text-center space-y-3">
                <h2 className="font-display text-lg font-semibold text-white">
                  Build your first execution roadmap
                </h2>
                <p className="text-sm text-slate-400 max-w-md mx-auto leading-relaxed">
                  Define your goal and daily bandwidth on the left. AURA will create a phased,
                  checkable action plan with time estimates, blockers, and a compounding daily habit.
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
