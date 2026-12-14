import 'dotenv/config';
import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  createAuraChatStream,
  formatGeminiError,
  runActionPlanner,
  runDecisionMaker,
  runStudySolver,
  runThoughtAnalyzer,
} from './server/gemini.ts';
import type { IncomingChatMessage } from './server/gemini.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const ALLOWED_LANGUAGES = new Set(['English', 'Hindi', 'Hinglish']);
const ALLOWED_DEPTHS = new Set(['Quick Revision', 'Step-by-Step', 'Deep Mastery']);
const ALLOWED_IMAGE_MIMES = new Set(['image/png', 'image/jpeg', 'image/webp']);

async function startServer() {
  const app = express();
  const PORT = Number(process.env.PORT) || 3000;

  app.use(express.json({ limit: '15mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, service: 'THINK AURA AI' });
  });

  // 1. AURA AI Chat (Streaming SSE)
  app.post('/api/chat', async (req, res) => {
    try {
      const { messages, depth } = req.body ?? {};
      if (!Array.isArray(messages) || messages.length === 0) {
        return res.status(400).json({ error: 'Please provide at least one message.' });
      }

      const sanitized: IncomingChatMessage[] = messages
        .filter(
          (m): m is IncomingChatMessage =>
            Boolean(m) &&
            (m.role === 'user' || m.role === 'assistant') &&
            typeof m.content === 'string' &&
            m.content.trim().length > 0
        )
        .slice(-30)
        .map((m) => ({
          role: m.role,
          content: m.content.slice(0, 12000),
        }));

      if (sanitized.length === 0) {
        return res.status(400).json({ error: 'Message content cannot be empty.' });
      }

      const chatDepth = depth === 'deep' ? 'deep' : 'balanced';

      res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
      res.setHeader('Cache-Control', 'no-cache, no-transform');
      res.setHeader('Connection', 'keep-alive');
      res.flushHeaders?.();

      const stream = await createAuraChatStream({
        messages: sanitized,
        depth: chatDepth,
      });

      for await (const chunk of stream) {
        const delta = chunk.text;
        if (delta) {
          res.write(`data: ${JSON.stringify({ text: delta })}\n\n`);
        }
      }

      res.write(`data: ${JSON.stringify({ done: true })}\n\n`);
      res.end();
    } catch (err) {
      const formatted = formatGeminiError(err);
      if (res.headersSent) {
        res.write(`data: ${JSON.stringify({ error: formatted.message })}\n\n`);
        res.end();
      } else {
        res.status(formatted.status).json({ error: formatted.message });
      }
    }
  });

  // 2. Thought Analyzer
  app.post('/api/analyze-thought', async (req, res) => {
    try {
      const { thought, context } = req.body ?? {};
      if (typeof thought !== 'string' || thought.trim().length < 5) {
        return res
          .status(400)
          .json({ error: 'Share a thought of at least a few words to analyze.' });
      }

      const result = await runThoughtAnalyzer({
        thought: thought.slice(0, 8000),
        context: typeof context === 'string' ? context.slice(0, 1500) : undefined,
      });
      res.json(result);
    } catch (err) {
      const formatted = formatGeminiError(err);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  // 3. Decision Maker
  app.post('/api/decide', async (req, res) => {
    try {
      const { dilemma, options, criteria } = req.body ?? {};
      if (typeof dilemma !== 'string' || dilemma.trim().length < 5) {
        return res.status(400).json({ error: 'Describe the decision you are facing.' });
      }

      const safeOptions = Array.isArray(options)
        ? options.filter((x): x is string => typeof x === 'string').slice(0, 6)
        : [];
      const safeCriteria = Array.isArray(criteria)
        ? criteria.filter((x): x is string => typeof x === 'string').slice(0, 6)
        : [];

      const result = await runDecisionMaker({
        dilemma: dilemma.slice(0, 5000),
        options: safeOptions,
        criteria: safeCriteria,
      });
      res.json(result);
    } catch (err) {
      const formatted = formatGeminiError(err);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  // 4. Action Planner
  app.post('/api/plan', async (req, res) => {
    try {
      const { goal, timeframe, dailyCapacity, constraints } = req.body ?? {};
      if (typeof goal !== 'string' || goal.trim().length < 4) {
        return res.status(400).json({ error: 'Enter the goal you want to plan.' });
      }

      const result = await runActionPlanner({
        goal: goal.slice(0, 4000),
        timeframe: typeof timeframe === 'string' && timeframe.trim() ? timeframe.slice(0, 120) : '30 Days',
        dailyCapacity:
          typeof dailyCapacity === 'string' && dailyCapacity.trim()
            ? dailyCapacity.slice(0, 120)
            : '1–2 hours per day',
        constraints: typeof constraints === 'string' ? constraints.slice(0, 1500) : undefined,
      });
      res.json(result);
    } catch (err) {
      const formatted = formatGeminiError(err);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  // 5. Study Solver (English / Hindi / Hinglish + optional image)
  app.post('/api/study', async (req, res) => {
    try {
      const { question, subject, language, depth, imageBase64, imageMimeType } = req.body ?? {};
      const cleanQuestion = typeof question === 'string' ? question.trim() : '';
      const hasImage = typeof imageBase64 === 'string' && imageBase64.length > 0;

      if (!cleanQuestion && !hasImage) {
        return res
          .status(400)
          .json({ error: 'Enter a study question or upload a photo of the problem.' });
      }

      if (hasImage && (!imageMimeType || !ALLOWED_IMAGE_MIMES.has(String(imageMimeType)))) {
        return res
          .status(400)
          .json({ error: 'Unsupported image format. Please upload a PNG, JPG, or WEBP image.' });
      }

      const validLanguage = ALLOWED_LANGUAGES.has(language)
        ? (language as 'English' | 'Hindi' | 'Hinglish')
        : 'English';
      const validDepth = ALLOWED_DEPTHS.has(depth)
        ? (depth as 'Quick Revision' | 'Step-by-Step' | 'Deep Mastery')
        : 'Step-by-Step';

      const result = await runStudySolver({
        question: cleanQuestion.slice(0, 6000),
        subject: typeof subject === 'string' && subject.trim() ? subject.slice(0, 80) : 'General',
        language: validLanguage,
        depth: validDepth,
        imageBase64: hasImage ? imageBase64 : undefined,
        imageMimeType: hasImage ? String(imageMimeType) : undefined,
      });
      res.json(result);
    } catch (err) {
      const formatted = formatGeminiError(err);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.get('/.well-known/assetlinks.json', (_req, res) => {
      const file = path.join(distPath, '.well-known', 'assetlinks.json');
      if (fs.existsSync(file)) {
        return res.type('application/json').sendFile(file);
      }
      return res.status(404).json({ error: 'Asset links file not found' });
    });
app.get('/.well-known/assetlinks.json', (_req, res) => {
  const file = path.join(distPath, '.well-known', 'assetlinks.json');

  if (fs.existsSync(file)) {
    return res.type('application/json').sendFile(file);
  }

  return res.status(404).json({ error: 'Asset links file not found' });
});
    app.use(express.static(distPath));
    app.use((_req, res) => {
      const indexFile = path.join(distPath, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build output not found.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`THINK AURA AI server running on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start THINK AURA AI server:', err);
  process.exit(1);
});
