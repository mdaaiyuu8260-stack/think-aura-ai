import { ArrowLeft, Globe, Sparkles, User } from 'lucide-react';
import type { WorkspaceMode } from '../types';

interface AboutViewProps {
  onBackToWorkspace: (mode: WorkspaceMode) => void;
}

export function AboutView({ onBackToWorkspace }: AboutViewProps) {
  return (
    <div className="flex-1 overflow-y-auto px-4 sm:px-6 lg:px-10 py-6">
      <div className="mx-auto max-w-4xl space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div>
            <p className="text-xs font-medium text-blue-300/90">
              THINK AURA AI · Application Overview
            </p>
            <h1 className="mt-1 font-display text-2xl sm:text-3xl font-bold text-white tracking-tight">
              About THINK AURA AI
            </h1>
          </div>
          <button
            type="button"
            onClick={() => onBackToWorkspace('chat')}
            className="self-start sm:self-auto inline-flex items-center gap-1.5 text-xs font-medium text-slate-300 hover:text-blue-300 transition-colors whitespace-nowrap cursor-pointer"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Back to AURA Chat</span>
          </button>
        </div>

        {/* Main Glass Panel */}
        <div className="rounded-2xl aura-glass p-6 sm:p-8 space-y-8">
          {/* App Identity */}
          <div className="flex flex-col sm:flex-row sm:items-center gap-5 pb-7 border-b border-white/[0.08]">
            <img
              src="/pwa-192x192.png"
              alt="THINK AURA AI logo"
              className="h-16 w-16 shrink-0 rounded-2xl object-cover shadow-lg shadow-blue-600/25"
            />
            <div className="space-y-1.5">
              <h2 className="font-display text-xl sm:text-2xl font-bold text-white tracking-tight">
                THINK AURA AI
              </h2>
              <p className="text-sm font-medium aura-gradient-text">
                Think Clearly. Solve Smarter.
              </p>
              <p className="text-sm text-slate-300 leading-relaxed max-w-2xl">
                A focused AI thinking workspace designed to help people untangle complex thoughts,
                evaluate tough decisions, structure actionable plans, and master academic concepts
                across English, Hindi, and Hinglish.
              </p>
            </div>
          </div>

          {/* About the Developer */}
          <section aria-labelledby="about-developer-heading" className="space-y-5">
            <div>
              <h2
                id="about-developer-heading"
                className="font-display text-lg sm:text-xl font-semibold text-white"
              >
                About the Developer
              </h2>
              <p className="mt-1.5 text-sm text-slate-300 leading-relaxed">
                THINK AURA AI — Created and developed by Abbu Ayyan, India.
              </p>
            </div>

            <dl className="grid grid-cols-1 sm:grid-cols-3 gap-5 pt-2 border-t border-white/[0.07]">
              <div className="space-y-1">
                <dt className="flex items-center gap-1.5 text-xs font-medium text-slate-400">
                  <User className="h-3.5 w-3.5 text-blue-400 shrink-0" />
                  <span>Name</span>
                </dt>
                <dd className="font-display text-base font-semibold text-white">Abbu Ayyan</dd>
              </div>

              <div className="space-y-1">
                <dt className="flex items-center gap-1.5 text-xs font-medium text-slate-400">
                  <Sparkles className="h-3.5 w-3.5 text-indigo-400 shrink-0" />
                  <span>Designation</span>
                </dt>
                <dd className="font-display text-base font-semibold text-white">
                  Founder &amp; Creator
                </dd>
              </div>

              <div className="space-y-1">
                <dt className="flex items-center gap-1.5 text-xs font-medium text-slate-400">
                  <Globe className="h-3.5 w-3.5 text-violet-400 shrink-0" />
                  <span>Country</span>
                </dt>
                <dd className="font-display text-base font-semibold text-white">India</dd>
              </div>
            </dl>
          </section>

          {/* AI Technology Provider Attribution */}
          <section className="pt-6 border-t border-white/[0.08] space-y-2">
            <h3 className="text-xs font-semibold tracking-wide text-slate-400">
              AI Technology Provider
            </h3>
            <p className="text-sm text-slate-300 leading-relaxed">
              THINK AURA AI is independently created and developed by Abbu Ayyan. Intelligent
              responses, structured analysis, and multilingual study assistance are powered by{' '}
              <span className="text-white font-medium">Google Gemini</span> as the underlying AI
              technology provider via a secure server-side integration.
            </p>
          </section>

          {/* Quiet Footer Credit */}
          <footer className="pt-5 border-t border-white/[0.08] flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-slate-400">
            <span>THINK AURA AI — Created and developed by Abbu Ayyan, India.</span>
            <span className="text-slate-500">Developed by Abbu Ayyan</span>
          </footer>
        </div>
      </div>
    </div>
  );
}
