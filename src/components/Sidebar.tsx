import React, { useMemo, useState } from 'react';
import {
  Brain,
  Check,
  GraduationCap,
  Info,
  ListChecks,
  MessageSquare,
  Pencil,
  Plus,
  Scale,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import type { ChatSession, WorkspaceMode } from '../types';
import { formatRelativeTime } from '../lib/storage';

interface SidebarProps {
  activeMode: WorkspaceMode;
  onSelectMode: (mode: WorkspaceMode) => void;
  sessions: ChatSession[];
  activeChatId: string | null;
  onNewChat: () => void;
  onSelectChat: (id: string) => void;
  onRenameChat: (id: string, title: string) => void;
  onDeleteChat: (id: string) => void;
  onClearChats: () => void;
  isOpenMobile: boolean;
  onCloseMobile: () => void;
}

const NAV_ITEMS: Array<{
  mode: WorkspaceMode;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { mode: 'chat', label: 'AURA Chat', icon: MessageSquare },
  { mode: 'thought', label: 'Thought Analyzer', icon: Brain },
  { mode: 'decision', label: 'Decision Maker', icon: Scale },
  { mode: 'planner', label: 'Action Planner', icon: ListChecks },
  { mode: 'study', label: 'Study Solver', icon: GraduationCap },
];

export function Sidebar({
  activeMode,
  onSelectMode,
  sessions,
  activeChatId,
  onNewChat,
  onSelectChat,
  onRenameChat,
  onDeleteChat,
  onClearChats,
  isOpenMobile,
  onCloseMobile,
}: SidebarProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingTitle, setEditingTitle] = useState('');
  const [confirmClear, setConfirmClear] = useState(false);

  const filteredSessions = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const sorted = [...sessions].sort((a, b) => b.updatedAt - a.updatedAt);
    if (!q) return sorted;
    return sorted.filter(
      (s) =>
        s.title.toLowerCase().includes(q) ||
        s.messages.some((m) => m.content.toLowerCase().includes(q))
    );
  }, [sessions, searchQuery]);

  const startRename = (session: ChatSession, e: React.MouseEvent) => {
    e.stopPropagation();
    setEditingId(session.id);
    setEditingTitle(session.title);
  };

  const commitRename = (id: string) => {
    const trimmed = editingTitle.trim();
    if (trimmed) {
      onRenameChat(id, trimmed);
    }
    setEditingId(null);
    setEditingTitle('');
  };

  const handleModeClick = (mode: WorkspaceMode) => {
    onSelectMode(mode);
    onCloseMobile();
  };

  const handleNewChatClick = () => {
    onNewChat();
    onCloseMobile();
  };

  const handleSelectSession = (id: string) => {
    onSelectChat(id);
    onCloseMobile();
  };

  const sidebarContent = (
    <div className="flex h-full flex-col bg-[#080D1B]/95 backdrop-blur-2xl border-r border-white/[0.08]">
      {/* Brand header */}
      <div className="flex items-center justify-between px-5 pt-5 pb-4">
        <button
          type="button"
          onClick={() => handleModeClick('chat')}
          className="flex items-center gap-3 text-left group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 rounded-lg"
        >
          <img
            src="/pwa-192x192.png"
            alt="THINK AURA AI logo"
            className="h-9 w-9 shrink-0 rounded-xl object-cover shadow-lg shadow-blue-600/20"
          />
          <span className="font-display text-[17px] font-bold tracking-tight text-white whitespace-nowrap shrink-0">
            THINK AURA AI
          </span>
        </button>

        <button
          type="button"
          onClick={onCloseMobile}
          aria-label="Close navigation menu"
          className="lg:hidden flex h-10 w-10 items-center justify-center rounded-lg text-slate-400 hover:bg-white/[0.06] hover:text-white transition-colors"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      {/* Primary New Chat action */}
      <div className="px-4 pb-4">
        <button
          type="button"
          onClick={handleNewChatClick}
          className="w-full flex items-center justify-center gap-2 rounded-xl aura-gradient-bg px-4 py-2.5 text-sm font-semibold text-white shadow-md shadow-blue-700/25 hover:brightness-110 active:scale-[0.99] transition-all whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400"
        >
          <Plus className="h-4 w-4 shrink-0" />
          <span>New Chat</span>
        </button>
      </div>

      {/* Workspace Modes */}
      <div className="px-3 pb-4 border-b border-white/[0.07]">
        <p className="px-2.5 pb-2 text-xs font-medium text-slate-400">Workspace</p>
        <nav className="space-y-1" aria-label="Workspace tools">
          {NAV_ITEMS.map(({ mode, label, icon: Icon }) => {
            const isActive = activeMode === mode;
            return (
              <button
                key={mode}
                type="button"
                onClick={() => handleModeClick(mode)}
                className={`w-full flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 ${
                  isActive
                    ? 'bg-gradient-to-r from-blue-600/25 to-violet-600/20 text-white border border-blue-400/25'
                    : 'text-slate-300 hover:bg-white/[0.05] hover:text-white border border-transparent'
                }`}
              >
                <Icon
                  className={`h-4 w-4 shrink-0 ${
                    isActive ? 'text-blue-300' : 'text-slate-400'
                  }`}
                />
                <span className="truncate">{label}</span>
              </button>
            );
          })}
        </nav>
      </div>

      {/* Chat History */}
      <div className="flex flex-1 min-h-0 flex-col px-3 pt-4 pb-3">
        <div className="flex items-center justify-between px-2.5 pb-2">
          <span className="text-xs font-medium text-slate-400">
            Chat History · <span className="font-mono tabular-nums">{sessions.length}</span>
          </span>
          {sessions.length > 0 && !confirmClear && (
            <button
              type="button"
              onClick={() => setConfirmClear(true)}
              className="text-xs text-slate-400 hover:text-rose-300 transition-colors cursor-pointer"
            >
              Clear
            </button>
          )}
          {confirmClear && (
            <div className="flex items-center gap-2 text-xs">
              <button
                type="button"
                onClick={() => {
                  onClearChats();
                  setConfirmClear(false);
                }}
                className="text-rose-400 hover:text-rose-300 font-medium cursor-pointer"
              >
                Confirm
              </button>
              <button
                type="button"
                onClick={() => setConfirmClear(false)}
                className="text-slate-400 hover:text-white cursor-pointer"
              >
                Cancel
              </button>
            </div>
          )}
        </div>

        {/* Search box */}
        {sessions.length > 0 && (
          <div className="px-1 pb-2.5">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-500" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search chats..."
                aria-label="Search chat history"
                className="w-full rounded-lg bg-white/[0.04] border border-white/[0.08] pl-8 pr-3 py-1.5 text-xs text-slate-200 placeholder:text-slate-500 focus:border-blue-500/60 focus:outline-none"
              />
            </div>
          </div>
        )}

        {/* Session List */}
        <div className="flex-1 overflow-y-auto space-y-1 pr-0.5">
          {filteredSessions.length === 0 ? (
            <div className="px-2.5 py-6 text-center">
              <p className="text-xs text-slate-500 leading-relaxed">
                {sessions.length === 0
                  ? 'Your conversations will appear here automatically.'
                  : 'No chats match your search.'}
              </p>
            </div>
          ) : (
            filteredSessions.map((session) => {
              const isSelected = activeMode === 'chat' && activeChatId === session.id;
              const isEditing = editingId === session.id;

              return (
                <div
                  key={session.id}
                  onClick={() => !isEditing && handleSelectSession(session.id)}
                  className={`group flex items-center justify-between gap-2 rounded-xl px-2.5 py-2 transition-colors cursor-pointer ${
                    isSelected
                      ? 'bg-white/[0.09] text-white'
                      : 'text-slate-300 hover:bg-white/[0.04] hover:text-white'
                  }`}
                >
                  <div className="min-w-0 flex-1">
                    {isEditing ? (
                      <div
                        className="flex items-center gap-1"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <input
                          type="text"
                          value={editingTitle}
                          onChange={(e) => setEditingTitle(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') commitRename(session.id);
                            if (e.key === 'Escape') setEditingId(null);
                          }}
                          autoFocus
                          className="w-full rounded bg-[#0E162B] border border-blue-500/60 px-2 py-0.5 text-xs text-white focus:outline-none"
                        />
                        <button
                          type="button"
                          onClick={() => commitRename(session.id)}
                          aria-label="Save chat title"
                          className="p-1 text-blue-400 hover:text-blue-300"
                        >
                          <Check className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    ) : (
                      <>
                        <p className="truncate text-[13px] font-medium leading-snug">
                          {session.title}
                        </p>
                        <p className="mt-0.5 text-[11px] text-slate-500 font-mono tabular-nums truncate">
                          {formatRelativeTime(session.updatedAt)} · {session.messages.length} msg
                          {session.messages.length === 1 ? '' : 's'}
                        </p>
                      </>
                    )}
                  </div>

                  {!isEditing && (
                    <div className="flex items-center gap-0.5 opacity-100 lg:opacity-0 lg:group-hover:opacity-100 transition-opacity shrink-0">
                      <button
                        type="button"
                        onClick={(e) => startRename(session, e)}
                        aria-label="Rename chat"
                        className="p-1.5 rounded-md text-slate-400 hover:bg-white/[0.08] hover:text-white transition-colors"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onDeleteChat(session.id);
                        }}
                        aria-label="Delete chat"
                        className="p-1.5 rounded-md text-slate-400 hover:bg-rose-500/15 hover:text-rose-300 transition-colors"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* Quiet footer */}
      <div className="px-3 py-3 border-t border-white/[0.07] space-y-2.5">
        <button
          type="button"
          onClick={() => handleModeClick('about')}
          className={`w-full flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 ${
            activeMode === 'about'
              ? 'bg-gradient-to-r from-blue-600/25 to-violet-600/20 text-white border border-blue-400/25'
              : 'text-slate-400 hover:bg-white/[0.05] hover:text-white border border-transparent'
          }`}
        >
          <Info
            className={`h-3.5 w-3.5 shrink-0 ${
              activeMode === 'about' ? 'text-blue-300' : 'text-slate-400'
            }`}
          />
          <span>About &amp; Developer</span>
        </button>
        <div className="px-2.5 space-y-0.5">
          <p className="text-[11px] text-slate-500">Think Clearly. Solve Smarter.</p>
          <p className="text-[11px] text-slate-400">Developed by Abbu Ayyan</p>
        </div>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop persistent sidebar */}
      <aside className="hidden lg:block w-[272px] shrink-0 h-dvh sticky top-0">
        {sidebarContent}
      </aside>

      {/* Mobile slide-over drawer */}
      {isOpenMobile && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/65 backdrop-blur-sm"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <aside className="relative z-10 w-[290px] max-w-[85vw] h-full shadow-2xl">
            {sidebarContent}
          </aside>
        </div>
      )}
    </>
  );
}
