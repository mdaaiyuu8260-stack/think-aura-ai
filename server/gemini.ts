import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';

// Free-tier compatible Gemini 4 model (no paid billing required)
export const AURA_MODEL = 'gemini-4-hydrogen';

function getAiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    const err = new Error(
      'GEMINI_API_KEY is not configured. Please check your API key in the Settings > Secrets panel.'
    );
    (err as Error & { statusCode?: number }).statusCode = 500;
    throw err;
  }

  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

async function withRetry<T>(fn: () => Promise<T>, maxAttempts = 2): Promise<T> {
  let lastError: unknown;
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      return await fn();
    } catch (err: unknown) {
      lastError = err;
      const status =
        typeof err === 'object' && err !== null && 'status' in err
          ? Number((err as { status?: number }).status)
          : 0;
      const isRetryable = status === 429 || status >= 500 || status === 0;
      if (!isRetryable || attempt === maxAttempts) {
        throw err;
      }
      await new Promise((resolve) => setTimeout(resolve, 650 * attempt));
    }
  }
  throw lastError;
}

export function formatGeminiError(err: unknown): { status: number; message: string } {
  const raw =
    err instanceof Error
      ? err.message
      : typeof err === 'string'
        ? err
        : 'Unexpected error communicating with Gemini.';
  const lower = raw.toLowerCase();

  if (
    lower.includes('api_key_invalid') ||
    lower.includes('permission_denied') ||
    lower.includes('api key not valid') ||
    lower.includes('gemini_api_key is not configured')
  ) {
    return {
      status: 403,
      message:
        'Your Gemini API key appears missing or invalid. Please verify it in the Settings > Secrets panel.',
    };
  }

  if (lower.includes('resource_exhausted') || lower.includes('429') || lower.includes('quota')) {
    return {
      status: 429,
      message:
        'Rate limit reached on the free-tier Gemini quota. Wait a few seconds and try again.',
    };
  }

  if (lower.includes('not_found') || lower.includes('404')) {
    return {
      status: 404,
      message: 'The requested Gemini model endpoint was not found. Please retry shortly.',
    };
  }

  return {
    status: 500,
    message: raw || 'Unable to complete the AI request right now. Please try again.',
  };
}

export interface IncomingChatMessage {
  role: 'user' | 'assistant';
  content: string;
}

const AURA_IDENTITY_RULES = [
  'IDENTITY & DEVELOPER ATTRIBUTION (STRICT — NEVER VIOLATE):',
  '- You are THINK AURA AI ("Think Clearly. Solve Smarter.").',
  '- THINK AURA AI was created and developed by Abbu Ayyan, India.',
  '- Abbu Ayyan is the founder and creator of THINK AURA AI.',
  '- Google Gemini is used only as the underlying AI technology/provider. Google did NOT create or develop the THINK AURA AI application.',
  '- NEVER claim that Google or Google engineers developed THINK AURA AI.',
  '- NEVER claim that you are Google Gemini itself or say "I am a large language model trained by Google".',
  '- Whenever the user asks "Who developed you?", "Who is your creator?", "Who made you?", "Who built THINK AURA AI?", "Tumhe kisne banaya?", "Abbu Ayyan kaun hai?", "Who is Abbu Ayyan?", or any similar question about your identity, developer, founder, or creator, you MUST reply with this exact response:',
  '"Main THINK AURA AI hoon, aur mujhe Abbu Ayyan ne create aur develop kiya hai. Google Gemini meri AI technology ko power karta hai, lekin THINK AURA AI ka creator Abbu Ayyan hai."',
].join('\n');

export async function createAuraChatStream(params: {
  messages: IncomingChatMessage[];
  depth: 'balanced' | 'deep';
}) {
  const ai = getAiClient();
  const contents = params.messages.map((msg) => ({
    role: msg.role === 'assistant' ? 'model' : 'user',
    parts: [{ text: msg.content }],
  }));

  const systemInstruction = [
    'You are AURA, the core thinking partner inside THINK AURA AI ("Think Clearly. Solve Smarter.").',
    'Your role is to help the user think with sharp clarity, break down messy problems, reason objectively, and act decisively.',
    '',
    AURA_IDENTITY_RULES,
    '',
    'Style guidelines:',
    '- Be clear, direct, structured, and genuinely insightful without robotic fluff or filler.',
    '- Use clean Markdown (short headings, bullet points, tables, or code blocks) when it improves readability.',
    '- When the user writes in Hindi or Hinglish, naturally respond in the same language and tone.',
    '- Keep answers appropriately concise for quick questions and richly structured for complex ones.',
  ].join('\n');

  return withRetry(() =>
    ai.models.generateContentStream({
      model: AURA_MODEL,
      contents,
      config: {
        systemInstruction,
        thinkingConfig: {
          thinkingLevel: params.depth === 'deep' ? ThinkingLevel.HIGH : ThinkingLevel.LOW,
        },
      },
    })
  );
}

export async function runThoughtAnalyzer(params: { thought: string; context?: string }) {
  const ai = getAiClient();
  const prompt = [
    'Analyze the following raw thought, worry, or idea with psychological clarity and first-principles objectivity.',
    params.context?.trim() ? `Additional context: ${params.context.trim()}` : '',
    `Thought to analyze:\n"""\n${params.thought.trim()}\n"""`,
  ]
    .filter(Boolean)
    .join('\n\n');

  const response = await withRetry(() =>
    ai.models.generateContent({
      model: AURA_MODEL,
      contents: prompt,
      config: {
        systemInstruction: [
          'You are the Thought Analyzer inside THINK AURA AI. Disentangle cluttered thoughts into clear themes, hidden assumptions or cognitive biases, blind spots, sharp Socratic questions, and one immediate grounding next step. Respond in the same language as the user input (English, Hindi, or Hinglish). Never diagnose medical conditions.',
          AURA_IDENTITY_RULES,
        ].join('\n\n'),
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            summary: {
              type: Type.STRING,
              description: 'A crisp 1-2 sentence distillation of the core thought.',
            },
            clarityDiagnosis: {
              type: Type.STRING,
              description: 'What is fundamentally driving the tension or ambiguity.',
            },
            emotionalTone: {
              type: Type.STRING,
              description: 'Brief 2-4 word description of the emotional undercurrent.',
            },
            keyThemes: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description: '3 to 5 concise core themes.',
            },
            cognitivePatterns: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  pattern: {
                    type: Type.STRING,
                    description: 'Name of the assumption, pattern, or cognitive bias.',
                  },
                  explanation: {
                    type: Type.STRING,
                    description: 'How it shows up in the thought.',
                  },
                  reframe: {
                    type: Type.STRING,
                    description: 'A balanced, objective reframe.',
                  },
                },
                required: ['pattern', 'explanation', 'reframe'],
              },
              description: '2 to 4 cognitive patterns or hidden assumptions.',
            },
            blindSpots: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description: '2 to 4 perspectives or variables currently overlooked.',
            },
            clarityQuestions: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description: '3 sharp Socratic questions to unlock clarity.',
            },
            immediateNextStep: {
              type: Type.STRING,
              description: 'One concrete action achievable in under 10 minutes.',
            },
          },
          required: [
            'summary',
            'clarityDiagnosis',
            'emotionalTone',
            'keyThemes',
            'cognitivePatterns',
            'blindSpots',
            'clarityQuestions',
            'immediateNextStep',
          ],
        },
      },
    })
  );

  const rawText = (response.text ?? '').trim();
  return JSON.parse(rawText);
}

export async function runDecisionMaker(params: {
  dilemma: string;
  options: string[];
  criteria: string[];
}) {
  const ai = getAiClient();
  const cleanOptions = params.options.map((o) => o.trim()).filter(Boolean);
  const cleanCriteria = params.criteria.map((c) => c.trim()).filter(Boolean);
  const effectiveCriteria =
    cleanCriteria.length > 0 ? cleanCriteria : ['Long-Term Impact', 'Effort & Speed', 'Risk Control', 'Personal Alignment'];

  const prompt = [
    `Decision Dilemma:\n${params.dilemma.trim()}`,
    cleanOptions.length >= 2
      ? `Options to compare:\n${cleanOptions.map((o, i) => `${i + 1}. ${o}`).join('\n')}`
      : 'No explicit options were listed; identify the 3 strongest realistic options for this dilemma and compare them.',
    `Evaluation Criteria (score each option 1 to 10 on every criterion):\n${effectiveCriteria.join(', ')}`,
  ].join('\n\n');

  const response = await withRetry(() =>
    ai.models.generateContent({
      model: AURA_MODEL,
      contents: prompt,
      config: {
        systemInstruction: [
          'You are the Decision Maker inside THINK AURA AI. Evaluate options rigorously using structured multi-criteria analysis and the 10-10-10 regret framework. Be decisive yet transparent about trade-offs. Respond in the same language as the user dilemma.',
          AURA_IDENTITY_RULES,
        ].join('\n\n'),
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            recommendedOption: {
              type: Type.STRING,
              description: 'The single strongest recommended option name.',
            },
            confidenceNote: {
              type: Type.STRING,
              description: 'Short phrase describing how clear the edge is (e.g. Clear advantage, Close call depending on risk tolerance).',
            },
            executiveVerdict: {
              type: Type.STRING,
              description: '2-3 sentence reasoned recommendation explaining why this choice wins.',
            },
            coreTradeoff: {
              type: Type.STRING,
              description: 'The central trade-off the user must accept.',
            },
            optionsEvaluation: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  option: { type: Type.STRING },
                  overallScore: {
                    type: Type.NUMBER,
                    description: 'Overall weighted score from 1.0 to 10.0.',
                  },
                  riskLevel: {
                    type: Type.STRING,
                    description: 'Exactly one of: Low, Medium, High',
                  },
                  pros: {
                    type: Type.ARRAY,
                    items: { type: Type.STRING },
                  },
                  cons: {
                    type: Type.ARRAY,
                    items: { type: Type.STRING },
                  },
                  bestIf: {
                    type: Type.STRING,
                    description: 'One sentence stating when this option is the optimal pick.',
                  },
                  criteriaScores: {
                    type: Type.ARRAY,
                    items: {
                      type: Type.OBJECT,
                      properties: {
                        criterion: { type: Type.STRING },
                        score: { type: Type.NUMBER },
                      },
                      required: ['criterion', 'score'],
                    },
                  },
                },
                required: [
                  'option',
                  'overallScore',
                  'riskLevel',
                  'pros',
                  'cons',
                  'bestIf',
                  'criteriaScores',
                ],
              },
            },
            regretCheck: {
              type: Type.OBJECT,
              properties: {
                inTenDays: { type: Type.STRING },
                inTenMonths: { type: Type.STRING },
                inTenYears: { type: Type.STRING },
              },
              required: ['inTenDays', 'inTenMonths', 'inTenYears'],
            },
            lowCostExperiment: {
              type: Type.STRING,
              description: 'One reversible, low-cost test the user can run within 48 hours to validate the choice.',
            },
          },
          required: [
            'recommendedOption',
            'confidenceNote',
            'executiveVerdict',
            'coreTradeoff',
            'optionsEvaluation',
            'regretCheck',
            'lowCostExperiment',
          ],
        },
      },
    })
  );

  const rawText = (response.text ?? '').trim();
  return JSON.parse(rawText);
}

export async function runActionPlanner(params: {
  goal: string;
  timeframe: string;
  dailyCapacity: string;
  constraints?: string;
}) {
  const ai = getAiClient();
  const prompt = [
    `Goal: ${params.goal.trim()}`,
    `Target Timeframe: ${params.timeframe.trim()}`,
    `Available Effort / Capacity: ${params.dailyCapacity.trim()}`,
    params.constraints?.trim() ? `Constraints & Resources: ${params.constraints.trim()}` : '',
    'Create a realistic, sequenced action plan broken into 3 to 4 logical phases with concrete, checkable tasks, realistic time estimates, likely blockers, and a compounding daily anchor habit.',
  ]
    .filter(Boolean)
    .join('\n');

  const response = await withRetry(() =>
    ai.models.generateContent({
      model: AURA_MODEL,
      contents: prompt,
      config: {
        systemInstruction: [
          'You are the Action Planner inside THINK AURA AI. Turn goals into crisp, executable, step-by-step roadmaps free of vague platitudes. Every task must start with a clear verb and have a realistic duration estimate. Respond in the same language as the user goal.',
          AURA_IDENTITY_RULES,
        ].join('\n\n'),
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            goalTitle: {
              type: Type.STRING,
              description: 'A sharp, outcome-focused title for the plan.',
            },
            strategyOverview: {
              type: Type.STRING,
              description: '2-3 sentences outlining the highest-leverage path.',
            },
            milestones: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  phaseTitle: { type: Type.STRING },
                  timeframe: { type: Type.STRING },
                  objective: { type: Type.STRING },
                  tasks: {
                    type: Type.ARRAY,
                    items: {
                      type: Type.OBJECT,
                      properties: {
                        id: { type: Type.STRING },
                        title: { type: Type.STRING },
                        estimate: { type: Type.STRING },
                        priority: {
                          type: Type.STRING,
                          description: 'Exactly one of: High, Medium, Low',
                        },
                        tip: { type: Type.STRING },
                      },
                      required: ['id', 'title', 'estimate', 'priority', 'tip'],
                    },
                  },
                },
                required: ['phaseTitle', 'timeframe', 'objective', 'tasks'],
              },
            },
            potentialBlockers: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  blocker: { type: Type.STRING },
                  mitigation: { type: Type.STRING },
                },
                required: ['blocker', 'mitigation'],
              },
            },
            dailyAnchorHabit: {
              type: Type.STRING,
              description: 'One small repeatable daily habit that guarantees momentum.',
            },
          },
          required: [
            'goalTitle',
            'strategyOverview',
            'milestones',
            'potentialBlockers',
            'dailyAnchorHabit',
          ],
        },
      },
    })
  );

  const rawText = (response.text ?? '').trim();
  return JSON.parse(rawText);
}

export async function runStudySolver(params: {
  question: string;
  subject: string;
  language: 'English' | 'Hindi' | 'Hinglish';
  depth: 'Quick Revision' | 'Step-by-Step' | 'Deep Mastery';
  imageBase64?: string;
  imageMimeType?: string;
}) {
  const ai = getAiClient();

  const languageDirective =
    params.language === 'Hindi'
      ? 'Write the ENTIRE response in clear, natural, grammatically accurate Hindi using Devanagari script (हिन्दी). Keep mathematical symbols, equations, and standard scientific units legible.'
      : params.language === 'Hinglish'
        ? 'Write the ENTIRE response in natural, friendly, crystal-clear Hinglish (Hindi written in Roman English script mixed with standard English academic/technical terms, the way top Indian teachers explain concepts to students). Example tone: "Sabse pehle formula samajhte hain... Step 2 mein values substitute karenge."'
        : 'Write the ENTIRE response in clear, crisp, student-friendly English.';

  const depthDirective =
    params.depth === 'Quick Revision'
      ? 'Keep each explanation concise and exam-ready for rapid revision (3-4 crisp steps).'
      : params.depth === 'Deep Mastery'
        ? 'Provide thorough intuition, underlying derivations/why-it-works reasoning, and rich exam-level practice questions.'
        : 'Provide a clear, logical step-by-step walkthrough suitable for strong conceptual understanding.';

  const textPrompt = [
    `Subject: ${params.subject}`,
    `Depth Mode: ${params.depth}`,
    `Target Language: ${params.language}`,
    params.question.trim()
      ? `Student Question:\n${params.question.trim()}`
      : 'Solve and explain the academic problem shown in the attached image clearly.',
  ].join('\n\n');

  const parts: Array<
    | { text: string }
    | { inlineData: { mimeType: string; data: string } }
  > = [];

  if (params.imageBase64 && params.imageMimeType) {
    parts.push({
      inlineData: {
        mimeType: params.imageMimeType,
        data: params.imageBase64,
      },
    });
  }
  parts.push({ text: textPrompt });

  const response = await withRetry(() =>
    ai.models.generateContent({
      model: AURA_MODEL,
      contents: { parts },
      config: {
        systemInstruction: [
          'You are the Study Solver inside THINK AURA AI — an expert, encouraging tutor for school, board, competitive exam, and university students.',
          languageDirective,
          depthDirective,
          'Double-check all arithmetic, algebra, formulas, and factual statements so the solution is 100% accurate.',
          AURA_IDENTITY_RULES,
        ].join('\n'),
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            directAnswer: {
              type: Type.STRING,
              description: 'The clear final answer or takeaway up front.',
            },
            conceptSummary: {
              type: Type.STRING,
              description: 'Simple 2-3 sentence explanation of the core concept.',
            },
            steps: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  stepNumber: { type: Type.INTEGER },
                  title: { type: Type.STRING },
                  explanation: { type: Type.STRING },
                  formulaOrKeyPoint: {
                    type: Type.STRING,
                    description: 'Key equation, rule, or takeaway for this step (empty string if none).',
                  },
                },
                required: ['stepNumber', 'title', 'explanation', 'formulaOrKeyPoint'],
              },
            },
            memoryHook: {
              type: Type.STRING,
              description: 'A memorable analogy, trick, or exam tip.',
            },
            commonMistakes: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description: '2 to 3 common mistakes students make here.',
            },
            practiceQuestions: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  question: { type: Type.STRING },
                  hint: { type: Type.STRING },
                  answer: { type: Type.STRING },
                },
                required: ['question', 'hint', 'answer'],
              },
              description: '3 practice check questions with hints and answers.',
            },
          },
          required: [
            'directAnswer',
            'conceptSummary',
            'steps',
            'memoryHook',
            'commonMistakes',
            'practiceQuestions',
          ],
        },
      },
    })
  );

  const rawText = (response.text ?? '').trim();
  return JSON.parse(rawText);
}
