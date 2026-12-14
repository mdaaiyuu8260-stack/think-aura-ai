import React, { useRef, useState } from 'react';
import {
  ArrowRight,
  ChevronDown,
  ChevronUp,
  ImagePlus,
  Loader2,
  MessageSquare,
  Trash2,
  X,
} from 'lucide-react';
import type { SavedStudySolution, StudyDepth, StudyLanguage } from '../types';
import { requestStudySolution } from '../lib/api';
import { formatRelativeTime, generateId } from '../lib/storage';

interface StudySolverViewProps {
  history: SavedStudySolution[];
  onSaveHistory: (item: SavedStudySolution) => void;
  onDeleteHistory: (id: string) => void;
  onSendToChat: (prompt: string, title?: string) => void;
}

const LANGUAGES: Array<{ value: StudyLanguage; label: string }> = [
  { value: 'English', label: 'English' },
  { value: 'Hindi', label: 'हिन्दी (Hindi)' },
  { value: 'Hinglish', label: 'Hinglish' },
];

const DEPTHS: StudyDepth[] = ['Quick Revision', 'Step-by-Step', 'Deep Mastery'];

const SUBJECTS = [
  'General',
  'Mathematics',
  'Physics',
  'Chemistry',
  'Biology',
  'Computer Science',
  'Economics',
  'History & Civics',
  'Literature',
];

const SAMPLES_BY_LANG: Record<StudyLanguage, { subject: string; question: string }> = {
  English: {
    subject: 'Physics',
    question:
      'A car accelerates uniformly from rest at 3 m/s² for 8 seconds. Calculate its final velocity and total distance covered.',
  },
  Hindi: {
    subject: 'Biology',
    question:
      'प्रकाश संश्लेषण (Photosynthesis) क्या है? इसकी रासायनिक समीकरण और पौधों के लिए इसके महत्व को समझाइए।',
  },
  Hinglish: {
    subject: 'Mathematics',
    question:
      'Quadratic equation 2x² - 7x + 3 = 0 ko factoring aur quadratic formula dono methods se solve karke samjhao.',
  },
};

export function StudySolverView({
  history,
  onSaveHistory,
  onDeleteHistory,
  onSendToChat,
}: StudySolverViewProps) {
  const [language, setLanguage] = useState<StudyLanguage>('Hinglish');
  const [subject, setSubject] = useState('Mathematics');
  const [depth, setDepth] = useState<StudyDepth>('Step-by-Step');
  const [question, setQuestion] = useState('');
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [imageBase64, setImageBase64] = useState<string | null>(null);
  const [imageMimeType, setImageMimeType] = useState<string | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(history[0]?.id ?? null);
  const [openHints, setOpenHints] = useState<Record<number, boolean>>({});
  const [openAnswers, setOpenAnswers] = useState<Record<number, boolean>>({});
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const activeItem = history.find((item) => item.id === selectedId) ?? history[0] ?? null;

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const validTypes = ['image/png', 'image/jpeg', 'image/webp'];
    if (!validTypes.includes(file.type)) {
      setError('Please upload a PNG, JPG, or WEBP photo.');
      return;
    }
    if (file.size > 6 * 1024 * 1024) {
      setError('Image is too large. Please choose a photo under 6 MB.');
      return;
    }

    setError(null);
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = String(reader.result ?? '');
      const base64Part = dataUrl.split(',')[1] ?? '';
      setImagePreview(dataUrl);
      setImageBase64(base64Part);
      setImageMimeType(file.type);
    };
    reader.readAsDataURL(file);
  };

  const clearImage = () => {
    setImagePreview(null);
    setImageBase64(null);
    setImageMimeType(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const loadSample = () => {
    const sample = SAMPLES_BY_LANG[language];
    setSubject(sample.subject);
    setQuestion(sample.question);
    setError(null);
  };

  const handleSolve = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = question.trim();
    if ((!trimmed && !imageBase64) || isLoading) return;

    setError(null);
    setIsLoading(true);
    try {
      const result = await requestStudySolution({
        question: trimmed,
        subject,
        language,
        depth,
        imageBase64: imageBase64 ?? undefined,
        imageMimeType: imageMimeType ?? undefined,
      });

      const entry: SavedStudySolution = {
        id: generateId('study'),
        question: trimmed || 'Solved from uploaded problem photo',
        subject,
        language,
        depth,
        hasImage: Boolean(imageBase64),
        result,
        createdAt: Date.now(),
      };
      onSaveHistory(entry);
      setSelectedId(entry.id);
      setOpenHints({});
      setOpenAnswers({});
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to solve study question.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex-1 overflow-y-auto px-4 sm:px-6 lg:px-10 py-6">
      <div className="mx-auto max-w-6xl space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div>
            <p className="text-xs font-medium text-blue-300/90">
              Study Solver · English, हिन्दी & Hinglish Tutor
            </p>
            <h1 className="mt-1 font-display text-2xl sm:text-3xl font-bold text-white tracking-tight">
              Master tough concepts in your preferred language
            </h1>
          </div>
          <button
            type="button"
            onClick={loadSample}
            className="self-start sm:self-auto text-xs text-blue-300 hover:text-blue-200 underline underline-offset-4 cursor-pointer whitespace-nowrap"
          >
            Load {language} sample
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Study Input Form */}
          <div className="lg:col-span-5 space-y-6">
            <form onSubmit={handleSolve} className="rounded-2xl aura-glass p-5 sm:p-6 space-y-5">
              {/* Language Selector */}
              <div>
                <span className="block text-xs font-medium text-slate-300 mb-2">
                  Explanation Language
                </span>
                <div
                  className="grid grid-cols-3 gap-1.5 rounded-xl bg-white/[0.04] p-1 border border-white/[0.08]"
                  role="group"
                  aria-label="Study language"
                >
                  {LANGUAGES.map((lang) => (
                    <button
                      key={lang.value}
                      type="button"
                      onClick={() => setLanguage(lang.value)}
                      className={`rounded-lg py-2 px-2 text-xs font-semibold transition-all whitespace-nowrap cursor-pointer ${
                        language === lang.value
                          ? 'aura-gradient-bg text-white shadow-sm'
                          : 'text-slate-400 hover:text-white'
                      }`}
                    >
                      {lang.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Subject & Depth */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label
                    htmlFor="study-subject"
                    className="block text-xs font-medium text-slate-300 mb-1.5"
                  >
                    Subject
                  </label>
                  <select
                    id="study-subject"
                    value={subject}
                    onChange={(e) => setSubject(e.target.value)}
                    className="w-full rounded-xl bg-[#070B16]/90 border border-white/[0.1] px-3 py-2.5 text-sm text-white focus:border-blue-500/60 focus:outline-none"
                  >
                    {SUBJECTS.map((s) => (
                      <option key={s} value={s} className="bg-[#0B1120] text-white">
                        {s}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="study-depth"
                    className="block text-xs font-medium text-slate-300 mb-1.5"
                  >
                    Explanation Depth
                  </label>
                  <select
                    id="study-depth"
                    value={depth}
                    onChange={(e) => setDepth(e.target.value as StudyDepth)}
                    className="w-full rounded-xl bg-[#070B16]/90 border border-white/[0.1] px-3 py-2.5 text-sm text-white focus:border-blue-500/60 focus:outline-none"
                  >
                    {DEPTHS.map((d) => (
                      <option key={d} value={d} className="bg-[#0B1120] text-white">
                        {d}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Question Input */}
              <div>
                <label
                  htmlFor="study-question"
                  className="block text-sm font-medium text-slate-200 mb-2"
                >
                  Ask your question or paste a problem
                </label>
                <textarea
                  id="study-question"
                  rows={5}
                  value={question}
                  onChange={(e) => setQuestion(e.target.value)}
                  placeholder={
                    language === 'Hindi'
                      ? 'अपना प्रश्न यहाँ लिखें या नीचे प्रश्न की फ़ोटो अपलोड करें...'
                      : language === 'Hinglish'
                        ? 'Apna doubt ya equation yahan likho, ya neeche question ki photo upload karo...'
                        : 'Type your math equation, science question, or concept to understand...'
                  }
                  className="w-full rounded-xl bg-[#070B16]/85 border border-white/[0.1] px-3.5 py-3 text-sm text-white placeholder:text-slate-500 focus:border-blue-500/60 focus:outline-none leading-relaxed"
                />
              </div>

              {/* Optional Photo Upload */}
              <div>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  onChange={handleImageChange}
                  className="hidden"
                />
                {imagePreview ? (
                  <div className="relative rounded-xl overflow-hidden border border-white/[0.12] bg-[#070B16]">
                    <img
                      src={imagePreview}
                      alt="Uploaded study problem"
                      className="max-h-44 w-full object-contain"
                    />
                    <button
                      type="button"
                      onClick={clearImage}
                      aria-label="Remove uploaded photo"
                      className="absolute top-2 right-2 flex h-8 w-8 items-center justify-center rounded-lg bg-black/75 text-white hover:bg-rose-600 transition-colors cursor-pointer"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="w-full flex items-center justify-center gap-2 rounded-xl border border-dashed border-white/[0.16] bg-white/[0.02] px-4 py-3 text-xs font-medium text-slate-300 hover:border-blue-400/50 hover:bg-blue-500/[0.06] transition-colors cursor-pointer"
                  >
                    <ImagePlus className="h-4 w-4 text-blue-300" />
                    <span>Upload textbook or handwritten question photo (optional)</span>
                  </button>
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
                disabled={isLoading || (!question.trim() && !imageBase64)}
                className="w-full inline-flex items-center justify-center gap-2 rounded-xl aura-gradient-bg px-4 py-2.5 text-sm font-semibold text-white shadow-md shadow-blue-700/25 hover:brightness-110 disabled:opacity-45 disabled:cursor-not-allowed transition-all cursor-pointer"
              >
                {isLoading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>Solving in {language}...</span>
                  </>
                ) : (
                  <>
                    <span>Solve in {language}</span>
                    <ArrowRight className="h-4 w-4" />
                  </>
                )}
              </button>
            </form>

            {/* Saved Study History */}
            {history.length > 0 && (
              <div className="rounded-2xl aura-glass-subtle p-5">
                <p className="text-xs font-medium text-slate-400 mb-3">
                  Recent Solutions · <span className="font-mono tabular-nums">{history.length}</span>
                </p>
                <div className="divide-y divide-white/[0.06]">
                  {history.map((item) => {
                    const isCurrent = activeItem?.id === item.id;
                    return (
                      <div
                        key={item.id}
                        onClick={() => {
                          setSelectedId(item.id);
                          setOpenHints({});
                          setOpenAnswers({});
                        }}
                        className="flex items-start justify-between gap-3 py-3 first:pt-1 last:pb-1 cursor-pointer"
                      >
                        <div className="min-w-0 flex-1">
                          <p
                            className={`text-sm truncate ${
                              isCurrent ? 'font-semibold text-blue-200' : 'text-slate-300'
                            }`}
                          >
                            {item.question}
                          </p>
                          <p className="mt-0.5 text-xs text-slate-500">
                            {item.language} · {item.subject} ·{' '}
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
                          aria-label="Delete study solution"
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

          {/* Solution Output */}
          <div className="lg:col-span-7">
            {isLoading ? (
              <div className="rounded-2xl aura-glass p-6 sm:p-8 space-y-5 animate-pulse">
                <div className="h-4 w-40 rounded bg-white/10" />
                <div className="h-8 w-4/5 rounded bg-white/10" />
                <div className="h-28 w-full rounded bg-white/[0.06]" />
                <div className="h-36 w-full rounded bg-white/[0.06]" />
              </div>
            ) : activeItem ? (
              <div className="rounded-2xl aura-glass p-6 sm:p-8 space-y-7">
                {/* Direct Answer */}
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-6 border-b border-white/[0.08]">
                  <div className="space-y-2">
                    <p className="text-xs text-slate-400">
                      {activeItem.language} · {activeItem.subject} · {activeItem.depth} ·{' '}
                      <span className="font-mono tabular-nums">
                        {formatRelativeTime(activeItem.createdAt)}
                      </span>
                    </p>
                    <h2 className="font-display text-xl sm:text-2xl font-bold text-white leading-snug">
                      {activeItem.result.directAnswer}
                    </h2>
                    <p className="text-sm text-slate-300 leading-relaxed pt-1">
                      {activeItem.result.conceptSummary}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      onSendToChat(
                        `Please continue teaching me in ${activeItem.language}.\n\nQuestion: ${activeItem.question}\nAnswer given: ${activeItem.result.directAnswer}\n\nGive me one more worked example at a slightly harder level and test my understanding.`,
                        `${activeItem.subject}: ${activeItem.question.slice(0, 32)}`
                      )
                    }
                    className="inline-flex items-center gap-2 rounded-xl border border-blue-400/30 bg-blue-500/15 px-3.5 py-2 text-xs font-semibold text-blue-100 hover:bg-blue-500/25 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <MessageSquare className="h-3.5 w-3.5" />
                    <span>Ask Follow-Up</span>
                  </button>
                </div>

                {/* Step-by-Step Walkthrough */}
                <div className="space-y-4">
                  <h3 className="text-xs font-semibold tracking-wide text-slate-400">
                    Step-by-Step Walkthrough
                  </h3>
                  <div className="divide-y divide-white/[0.07]">
                    {activeItem.result.steps.map((step) => (
                      <div key={step.stepNumber} className="py-4 first:pt-0 last:pb-0 space-y-2">
                        <p className="font-display text-base font-semibold text-white">
                          <span className="font-mono text-xs text-blue-400 mr-2 tabular-nums">
                            0{step.stepNumber}.
                          </span>
                          {step.title}
                        </p>
                        <p className="text-sm text-slate-300 leading-relaxed whitespace-pre-line">
                          {step.explanation}
                        </p>
                        {step.formulaOrKeyPoint?.trim() && (
                          <p className="font-mono text-xs text-blue-200 bg-[#070B16]/80 border border-white/[0.08] rounded-lg px-3 py-2 inline-block">
                            {step.formulaOrKeyPoint}
                          </p>
                        )}
                      </div>
                    ))}
                  </div>
                </div>

                {/* Memory Hook & Common Mistakes */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-5 border-t border-white/[0.08]">
                  <div className="space-y-1.5">
                    <h3 className="text-xs font-semibold tracking-wide text-violet-300">
                      Memory Hook & Exam Tip
                    </h3>
                    <p className="text-sm text-slate-200 leading-relaxed">
                      {activeItem.result.memoryHook}
                    </p>
                  </div>
                  <div className="space-y-1.5">
                    <h3 className="text-xs font-semibold tracking-wide text-rose-300">
                      Common Mistakes to Avoid
                    </h3>
                    <ul className="space-y-1.5 text-sm text-slate-300 list-disc pl-4 leading-relaxed">
                      {activeItem.result.commonMistakes.map((mistake, idx) => (
                        <li key={idx}>{mistake}</li>
                      ))}
                    </ul>
                  </div>
                </div>

                {/* Interactive Self-Check Practice Quiz */}
                <div className="pt-5 border-t border-white/[0.08] space-y-3.5">
                  <h3 className="text-xs font-semibold tracking-wide text-slate-400">
                    Quick Self-Check Practice
                  </h3>
                  <div className="divide-y divide-white/[0.07]">
                    {activeItem.result.practiceQuestions.map((pq, idx) => {
                      const hintVisible = Boolean(openHints[idx]);
                      const answerVisible = Boolean(openAnswers[idx]);
                      return (
                        <div key={idx} className="py-4 first:pt-1 last:pb-0 space-y-2.5">
                          <p className="text-sm font-medium text-white leading-relaxed">
                            <span className="font-mono text-xs text-blue-400 mr-2 tabular-nums">
                              Q{idx + 1}.
                            </span>
                            {pq.question}
                          </p>
                          <div className="flex items-center gap-4 text-xs">
                            <button
                              type="button"
                              onClick={() =>
                                setOpenHints((prev) => ({ ...prev, [idx]: !prev[idx] }))
                              }
                              className="inline-flex items-center gap-1 text-slate-400 hover:text-blue-300 transition-colors cursor-pointer"
                            >
                              <span>{hintVisible ? 'Hide Hint' : 'Show Hint'}</span>
                              {hintVisible ? (
                                <ChevronUp className="h-3.5 w-3.5" />
                              ) : (
                                <ChevronDown className="h-3.5 w-3.5" />
                              )}
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                setOpenAnswers((prev) => ({ ...prev, [idx]: !prev[idx] }))
                              }
                              className="inline-flex items-center gap-1 text-blue-300 hover:text-blue-200 transition-colors cursor-pointer"
                            >
                              <span>{answerVisible ? 'Hide Answer' : 'Reveal Answer'}</span>
                              {answerVisible ? (
                                <ChevronUp className="h-3.5 w-3.5" />
                              ) : (
                                <ChevronDown className="h-3.5 w-3.5" />
                              )}
                            </button>
                          </div>

                          {hintVisible && (
                            <p className="text-xs text-amber-200/90 leading-relaxed">
                              <span className="font-semibold">Hint: </span>
                              {pq.hint}
                            </p>
                          )}
                          {answerVisible && (
                            <p className="text-xs text-emerald-200/95 leading-relaxed">
                              <span className="font-semibold">Answer: </span>
                              {pq.answer}
                            </p>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            ) : (
              <div className="rounded-2xl aura-glass-subtle p-10 text-center space-y-3">
                <h2 className="font-display text-lg font-semibold text-white">
                  Your multilingual study partner is ready
                </h2>
                <p className="text-sm text-slate-400 max-w-md mx-auto leading-relaxed">
                  Choose English, हिन्दी (Hindi), or Hinglish, type any doubt or upload a problem
                  photo, and get step-by-step explanations plus interactive practice checks.
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
