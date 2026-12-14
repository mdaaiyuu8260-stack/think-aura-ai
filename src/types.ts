export type WorkspaceMode = 'chat' | 'thought' | 'decision' | 'planner' | 'study' | 'about';

export type ChatDepth = 'balanced' | 'deep';

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  createdAt: number;
}

export interface ChatSession {
  id: string;
  title: string;
  messages: ChatMessage[];
  depth: ChatDepth;
  updatedAt: number;
  createdAt: number;
  contextTag?: string;
}

export interface ThoughtPatternItem {
  pattern: string;
  explanation: string;
  reframe: string;
}

export interface ThoughtAnalysisResult {
  summary: string;
  clarityDiagnosis: string;
  emotionalTone: string;
  keyThemes: string[];
  cognitivePatterns: ThoughtPatternItem[];
  blindSpots: string[];
  clarityQuestions: string[];
  immediateNextStep: string;
}

export interface SavedThoughtAnalysis {
  id: string;
  input: string;
  context: string;
  result: ThoughtAnalysisResult;
  createdAt: number;
}

export interface DecisionCriterionScore {
  criterion: string;
  score: number;
}

export interface DecisionOptionEvaluation {
  option: string;
  overallScore: number;
  riskLevel: 'Low' | 'Medium' | 'High';
  pros: string[];
  cons: string[];
  bestIf: string;
  criteriaScores: DecisionCriterionScore[];
}

export interface DecisionResult {
  recommendedOption: string;
  confidenceNote: string;
  executiveVerdict: string;
  coreTradeoff: string;
  optionsEvaluation: DecisionOptionEvaluation[];
  regretCheck: {
    inTenDays: string;
    inTenMonths: string;
    inTenYears: string;
  };
  lowCostExperiment: string;
}

export interface SavedDecision {
  id: string;
  dilemma: string;
  options: string[];
  criteria: string[];
  result: DecisionResult;
  createdAt: number;
}

export interface ActionPlanTask {
  id: string;
  title: string;
  estimate: string;
  priority: 'High' | 'Medium' | 'Low';
  tip: string;
  completed?: boolean;
}

export interface ActionPlanMilestone {
  phaseTitle: string;
  timeframe: string;
  objective: string;
  tasks: ActionPlanTask[];
}

export interface ActionPlanBlocker {
  blocker: string;
  mitigation: string;
}

export interface ActionPlanResult {
  goalTitle: string;
  strategyOverview: string;
  milestones: ActionPlanMilestone[];
  potentialBlockers: ActionPlanBlocker[];
  dailyAnchorHabit: string;
}

export interface SavedActionPlan {
  id: string;
  goal: string;
  timeframe: string;
  dailyCapacity: string;
  result: ActionPlanResult;
  createdAt: number;
}

export type StudyLanguage = 'English' | 'Hindi' | 'Hinglish';
export type StudyDepth = 'Quick Revision' | 'Step-by-Step' | 'Deep Mastery';

export interface StudyStep {
  stepNumber: number;
  title: string;
  explanation: string;
  formulaOrKeyPoint: string;
}

export interface StudyPracticeQuestion {
  question: string;
  hint: string;
  answer: string;
}

export interface StudyResult {
  directAnswer: string;
  conceptSummary: string;
  steps: StudyStep[];
  memoryHook: string;
  commonMistakes: string[];
  practiceQuestions: StudyPracticeQuestion[];
}

export interface SavedStudySolution {
  id: string;
  question: string;
  subject: string;
  language: StudyLanguage;
  depth: StudyDepth;
  hasImage: boolean;
  result: StudyResult;
  createdAt: number;
}
