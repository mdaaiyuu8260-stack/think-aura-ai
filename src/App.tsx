import { useEffect, useRef, useState } from 'react';
import { Menu, Plus } from 'lucide-react';
import type {
  ChatDepth,
  ChatMessage,
  ChatSession,
  SavedActionPlan,
  SavedDecision,
  SavedStudySolution,
  SavedThoughtAnalysis,
  WorkspaceMode,
} from './types';
import {
  deriveChatTitle,
  generateId,
  loadActionPlanHistory,
  loadChatSessions,
  loadDecisionHistory,
  loadStudyHistory,
  loadThoughtHistory,
  saveActionPlanHistory,
  saveChatSessions,
  saveDecisionHistory,
  saveStudyHistory,
  saveThoughtHistory,
} from './lib/storage';
import { streamChatMessage } from './lib/api';
import { Sidebar } from './components/Sidebar';
import { AuraChatView } from './components/AuraChatView';
import { ThoughtAnalyzerView } from './components/ThoughtAnalyzerView';
import { DecisionMakerView } from './components/DecisionMakerView';
import { ActionPlannerView } from './components/ActionPlannerView';
import { StudySolverView } from './components/StudySolverView';
import { AboutView } from './components/AboutView';
import { PWAInstallButton } from './components/PWAInstallButton';
import { OfflineIndicator } from './components/OfflineIndicator';

const MODE_META: Record<WorkspaceMode, string> = {
  chat: 'AURA Chat',
  thought: 'Thought Analyzer',
  decision: 'Decision Maker',
  planner: 'Action Planner',
  study: 'Study Solver',
  about: 'About',
};

export default function App() {
  const [activeMode, setActiveMode] = useState<WorkspaceMode>('chat');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Persisted Workspace History
  const [sessions, setSessions] = useState<ChatSession[]>(() => loadChatSessions());
  const [activeChatId, setActiveChatId] = useState<string | null>(() => {
    const initial = loadChatSessions();
    return initial[0]?.id ?? null;
  });
  const [chatDepth, setChatDepth] = useState<ChatDepth>('balanced');
  const [isStreaming, setIsStreaming] = useState(false);
  const [chatError, setChatError] = useState<string | null>(null);

  const [thoughtHistory, setThoughtHistory] = useState<SavedThoughtAnalysis[]>(() =>
    loadThoughtHistory()
  );
  const [decisionHistory, setDecisionHistory] = useState<SavedDecision[]>(() =>
    loadDecisionHistory()
  );
  const [planHistory, setPlanHistory] = useState<SavedActionPlan[]>(() =>
    loadActionPlanHistory()
  );
  const [studyHistory, setStudyHistory] = useState<SavedStudySolution[]>(() =>
    loadStudyHistory()
  );

  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    saveChatSessions(sessions);
  }, [sessions]);

  useEffect(() => {
    saveThoughtHistory(thoughtHistory);
  }, [thoughtHistory]);

  useEffect(() => {
    saveDecisionHistory(decisionHistory);
  }, [decisionHistory]);

  useEffect(() => {
    saveActionPlanHistory(planHistory);
  }, [planHistory]);

  useEffect(() => {
    saveStudyHistory(studyHistory);
  }, [studyHistory]);

  const activeSession = sessions.find((s) => s.id === activeChatId) ?? null;

  const handleStopStreaming = () => {
    abortRef.current?.abort();
    abortRef.current = null;
    setIsStreaming(false);
  };

  const handleNewChat = () => {
    if (isStreaming) handleStopStreaming();
    setActiveChatId(null);
    setChatError(null);
    setActiveMode('chat');
  };

  const handleSelectChat = (id: string) => {
    if (isStreaming) handleStopStreaming();
    setActiveChatId(id);
    setChatError(null);
    setActiveMode('chat');
  };

  const handleRenameChat = (id: string, title: string) => {
    setSessions((prev) =>
      prev.map((s) => (s.id === id ? { ...s, title, updatedAt: Date.now() } : s))
    );
  };

  const handleDeleteChat = (id: string) => {
    if (activeChatId === id) {
      if (isStreaming) handleStopStreaming();
      setActiveChatId(null);
    }
    setSessions((prev) => prev.filter((s) => s.id !== id));
  };

  const handleClearChats = () => {
    if (isStreaming) handleStopStreaming();
    setSessions([]);
    setActiveChatId(null);
    setChatError(null);
  };

  const runChatStream = async (
    targetSessionId: string,
    conversationForApi: Array<{ role: 'user' | 'assistant'; content: string }>,
    assistantMsgId: string,
    depthToUse: ChatDepth
  ) => {
    const controller = new AbortController();
    abortRef.current = controller;
    setIsStreaming(true);
    setChatError(null);

    try {
      await streamChatMessage({
        messages: conversationForApi,
        depth: depthToUse,
        signal: controller.signal,
        onChunk: (delta) => {
          setSessions((prev) =>
            prev.map((session) =>
              session.id !== targetSessionId
                ? session
                : {
                    ...session,
                    updatedAt: Date.now(),
                    messages: session.messages.map((m) =>
                      m.id === assistantMsgId ? { ...m, content: m.content + delta } : m
                    ),
                  }
            )
          );
        },
      });
    } catch (err) {
      if ((err as Error)?.name !== 'AbortError') {
        const message =
          err instanceof Error ? err.message : 'Unable to reach AURA AI right now.';
        setChatError(message);
        // Remove empty assistant placeholder if streaming failed before first chunk
        setSessions((prev) =>
          prev.map((session) =>
            session.id !== targetSessionId
              ? session
              : {
                  ...session,
                  messages: session.messages.filter(
                    (m) => !(m.id === assistantMsgId && m.content.trim() === '')
                  ),
                }
          )
        );
      }
    } finally {
      if (abortRef.current === controller) {
        abortRef.current = null;
      }
      setIsStreaming(false);
    }
  };

  const handleSendMessage = (content: string, customTitle?: string, forceNewSession = false) => {
    const trimmed = content.trim();
    if (!trimmed || isStreaming) return;

    const now = Date.now();
    const userMsg: ChatMessage = {
      id: generateId('msg'),
      role: 'user',
      content: trimmed,
      createdAt: now,
    };
    const assistantMsg: ChatMessage = {
      id: generateId('msg'),
      role: 'assistant',
      content: '',
      createdAt: now + 1,
    };

    const existing = forceNewSession ? null : sessions.find((s) => s.id === activeChatId) ?? null;

    if (!existing) {
      const newId = generateId('chat');
      const newSession: ChatSession = {
        id: newId,
        title: customTitle ? deriveChatTitle(customTitle) : deriveChatTitle(trimmed),
        messages: [userMsg, assistantMsg],
        depth: chatDepth,
        createdAt: now,
        updatedAt: now,
      };
      setSessions((prev) => [newSession, ...prev]);
      setActiveChatId(newId);
      setActiveMode('chat');
      void runChatStream(
        newId,
        [{ role: 'user', content: trimmed }],
        assistantMsg.id,
        chatDepth
      );
    } else {
      const apiMessages = [
        ...existing.messages.map((m) => ({ role: m.role, content: m.content })),
        { role: 'user' as const, content: trimmed },
      ];
      setSessions((prev) =>
        prev.map((s) =>
          s.id === existing.id
            ? {
                ...s,
                updatedAt: now,
                depth: chatDepth,
                messages: [...s.messages, userMsg, assistantMsg],
              }
            : s
        )
      );
      void runChatStream(existing.id, apiMessages, assistantMsg.id, chatDepth);
    }
  };

  const handleRegenerateLast = () => {
    if (!activeSession || isStreaming || activeSession.messages.length === 0) return;

    const withoutLastAssistant =
      activeSession.messages[activeSession.messages.length - 1]?.role === 'assistant'
        ? activeSession.messages.slice(0, -1)
        : activeSession.messages;

    if (withoutLastAssistant.length === 0) return;

    const assistantMsg: ChatMessage = {
      id: generateId('msg'),
      role: 'assistant',
      content: '',
      createdAt: Date.now(),
    };

    setSessions((prev) =>
      prev.map((s) =>
        s.id === activeSession.id
          ? {
              ...s,
              updatedAt: Date.now(),
              messages: [...withoutLastAssistant, assistantMsg],
            }
          : s
      )
    );

    const apiMessages = withoutLastAssistant.map((m) => ({
      role: m.role,
      content: m.content,
    }));

    void runChatStream(activeSession.id, apiMessages, assistantMsg.id, chatDepth);
  };

  const handleContinueInChat = (prompt: string, title?: string) => {
    if (isStreaming) handleStopStreaming();
    handleSendMessage(prompt, title, true);
  };

  return (
    <div className="min-h-dvh flex aura-canvas text-[#EEF2FF]">
      <Sidebar
        activeMode={activeMode}
        onSelectMode={setActiveMode}
        sessions={sessions}
        activeChatId={activeChatId}
        onNewChat={handleNewChat}
        onSelectChat={handleSelectChat}
        onRenameChat={handleRenameChat}
        onDeleteChat={handleDeleteChat}
        onClearChats={handleClearChats}
        isOpenMobile={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      <div className="flex flex-1 min-w-0 flex-col h-dvh">
        {/* Clean Top Workspace Header */}
        <header className="shrink-0 h-14 px-4 sm:px-6 lg:px-10 border-b border-white/[0.08] bg-[#070B16]/75 backdrop-blur-xl flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden flex h-10 w-10 items-center justify-center rounded-lg text-slate-300 hover:bg-white/[0.06] hover:text-white transition-colors shrink-0"
            >
              <Menu className="h-5 w-5" />
            </button>

            <div className="flex items-center gap-2 text-sm min-w-0">
              <span className="font-display font-semibold text-white whitespace-nowrap shrink-0">
                {MODE_META[activeMode]}
              </span>
              {activeMode === 'chat' && activeSession && (
                <>
                  <span className="text-slate-600 shrink-0" aria-hidden="true">
                    /
                  </span>
                  <span className="text-slate-400 truncate max-w-[180px] sm:max-w-[340px]">
                    {activeSession.title}
                  </span>
                </>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <PWAInstallButton />
            <button
              type="button"
              onClick={handleNewChat}
              className="inline-flex items-center gap-1.5 rounded-lg border border-white/[0.12] bg-white/[0.04] px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-white/[0.09] hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>New Chat</span>
            </button>
          </div>
        </header>

        {/* Active Tool Viewport */}
        <main className="flex flex-1 min-h-0 flex-col">
          {activeMode === 'chat' && (
            <AuraChatView
              session={activeSession}
              depth={chatDepth}
              onChangeDepth={setChatDepth}
              isStreaming={isStreaming}
              error={chatError}
              onSendMessage={(text) => handleSendMessage(text)}
              onStopStreaming={handleStopStreaming}
              onRegenerateLast={handleRegenerateLast}
              onSwitchMode={setActiveMode}
            />
          )}

          {activeMode === 'thought' && (
            <ThoughtAnalyzerView
              history={thoughtHistory}
              onSaveHistory={(item) => setThoughtHistory((prev) => [item, ...prev])}
              onDeleteHistory={(id) =>
                setThoughtHistory((prev) => prev.filter((item) => item.id !== id))
              }
              onSendToChat={handleContinueInChat}
            />
          )}

          {activeMode === 'decision' && (
            <DecisionMakerView
              history={decisionHistory}
              onSaveHistory={(item) => setDecisionHistory((prev) => [item, ...prev])}
              onDeleteHistory={(id) =>
                setDecisionHistory((prev) => prev.filter((item) => item.id !== id))
              }
              onSendToChat={handleContinueInChat}
            />
          )}

          {activeMode === 'planner' && (
            <ActionPlannerView
              history={planHistory}
              onSaveHistory={(item) => setPlanHistory((prev) => [item, ...prev])}
              onUpdatePlan={(updated) =>
                setPlanHistory((prev) =>
                  prev.map((item) => (item.id === updated.id ? updated : item))
                )
              }
              onDeleteHistory={(id) =>
                setPlanHistory((prev) => prev.filter((item) => item.id !== id))
              }
              onSendToChat={handleContinueInChat}
            />
          )}

          {activeMode === 'study' && (
            <StudySolverView
              history={studyHistory}
              onSaveHistory={(item) => setStudyHistory((prev) => [item, ...prev])}
              onDeleteHistory={(id) =>
                setStudyHistory((prev) => prev.filter((item) => item.id !== id))
              }
              onSendToChat={handleContinueInChat}
            />
          )}

          {activeMode === 'about' && (
            <AboutView onBackToWorkspace={setActiveMode} />
          )}
        </main>
      </div>
      <OfflineIndicator />
    </div>
  );
}
