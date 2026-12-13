import 'dotenv/config';
import express from 'express';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { WebSocketServer } from 'ws';
import type { AzaselVoiceName, BlockerLevel, ChatMessage, DuckAiPersona } from './src/types/browser.ts';
import { browseAndStripAds, searchDuckDuckGo } from './server/privacyEngine.ts';
import {
  attachAzaselLiveWebSocket,
  extractDocumentTextWithGemini,
  runGametaSuperagent,
  streamDuckAiChat,
  synthesizeAzaselSpeech,
  transcribeAudioBase64,
} from './server/geminiService.ts';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';

async function startServer(): Promise<void> {
  const app = express();
  app.use(express.json({ limit: '15mb' }));

  // DuckDuckGo live privacy search endpoint
  app.get('/api/search', async (req, res) => {
    const q = typeof req.query.q === 'string' ? req.query.q : '';
    if (!q.trim()) {
      res.status(400).json({ error: 'Falta el parámetro de búsqueda q.' });
      return;
    }
    try {
      const data = await searchDuckDuckGo(q);
      res.json(data);
    } catch (err) {
      res.status(500).json({ error: err instanceof Error ? err.message : 'Error en la búsqueda privada.' });
    }
  });

  // Ad-blocking & tracker-stripping web reader proxy
  app.post('/api/browse', async (req, res) => {
    const body = (req.body || {}) as { url?: unknown; blockerLevel?: unknown };
    const url = typeof body.url === 'string' ? body.url.trim() : '';
    const blockerLevel: BlockerLevel = body.blockerLevel === 'standard' ? 'standard' : 'strict';
    if (!url) {
      res.status(400).json({ error: 'Debes proporcionar una URL válida.' });
      return;
    }
    try {
      const page = await browseAndStripAds(url, blockerLevel);
      res.json(page);
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'No se pudo cargar la página solicitada.' });
    }
  });

  // Duck.ai anonymized streaming chat endpoint
  app.post('/api/duck-ai', async (req, res) => {
    const body = (req.body || {}) as {
      messages?: ChatMessage[];
      persona?: DuckAiPersona;
      memoryContext?: string;
      pageContext?: { title?: string; url?: string; content?: string };
    };
    const messages = Array.isArray(body.messages) ? body.messages.slice(-20) : [];
    const persona: DuckAiPersona =
      body.persona === 'muse-architect' || body.persona === 'privacy-researcher' ? body.persona : 'duck-ai';

    if (messages.length === 0) {
      res.status(400).json({ error: 'No hay mensajes en la conversación.' });
      return;
    }

    res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('Connection', 'keep-alive');

    try {
      await streamDuckAiChat(messages, persona, body.pageContext, body.memoryContext, (chunk) => {
        res.write(`data: ${JSON.stringify({ type: 'chunk', text: chunk })}\n\n`);
      });
      res.write(`data: ${JSON.stringify({ type: 'done' })}\n\n`);
      res.end();
    } catch (err) {
      res.write(
        `data: ${JSON.stringify({
          type: 'error',
          error: err instanceof Error ? err.message : 'Error en Duck.ai',
        })}\n\n`
      );
      res.end();
    }
  });

  // GAMETA & Azasel IA Superagent autonomous mission endpoint (SSE)
  app.post('/api/gameta-agent', async (req, res) => {
    const body = (req.body || {}) as {
      prompt?: unknown;
      autoOpenTabs?: unknown;
      agentIdentity?: unknown;
      memoryContext?: unknown;
      currentPage?: { title?: string; url?: string; content?: string };
    };
    const prompt = typeof body.prompt === 'string' ? body.prompt.trim() : '';
    if (!prompt) {
      res.status(400).json({ error: 'Escribe una instrucción para el superagente.' });
      return;
    }

    res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('Connection', 'keep-alive');

    try {
      await runGametaSuperagent(
        prompt,
        {
          autoOpenTabs: Boolean(body.autoOpenTabs),
          agentIdentity: body.agentIdentity === 'azasel' ? 'azasel' : 'gameta',
          memoryContext: typeof body.memoryContext === 'string' ? body.memoryContext : undefined,
          currentPage: body.currentPage,
        },
        (event) => {
          res.write(`data: ${JSON.stringify(event)}\n\n`);
        }
      );
      res.write(`data: ${JSON.stringify({ type: 'stream_end' })}\n\n`);
      res.end();
    } catch (err) {
      res.write(
        `data: ${JSON.stringify({
          id: `err-${Date.now()}`,
          type: 'error',
          title: err instanceof Error ? err.message : 'Error en Superagente',
          timestamp: Date.now(),
        })}\n\n`
      );
      res.end();
    }
  });

  // Azasel IA Text-to-Speech endpoint (WAV audio output for avatar)
  app.post('/api/azasel-tts', async (req, res) => {
    const body = (req.body || {}) as { text?: unknown; voiceName?: unknown; style?: unknown };
    const text = typeof body.text === 'string' ? body.text : '';
    const voiceName = (typeof body.voiceName === 'string' ? body.voiceName : 'Fenrir') as AzaselVoiceName;
    const style = typeof body.style === 'string' ? body.style : undefined;
    if (!text.trim()) {
      res.status(400).json({ error: 'Falta texto para generar voz.' });
      return;
    }
    try {
      const result = await synthesizeAzaselSpeech(text, voiceName, style);
      res.json(result);
    } catch (err) {
      res.status(500).json({ error: err instanceof Error ? err.message : 'Error al sintetizar voz.' });
    }
  });

  // Audio transcription endpoint for uploaded voice files
  app.post('/api/azasel-transcribe', async (req, res) => {
    const body = (req.body || {}) as { audioBase64?: unknown; mimeType?: unknown };
    const audioBase64 = typeof body.audioBase64 === 'string' ? body.audioBase64 : '';
    const mimeType = typeof body.mimeType === 'string' ? body.mimeType : 'audio/mp3';
    if (!audioBase64) {
      res.status(400).json({ error: 'Falta el archivo de audio.' });
      return;
    }
    try {
      const transcript = await transcribeAudioBase64(audioBase64, mimeType);
      res.json({ transcript });
    } catch (err) {
      res.status(500).json({ error: err instanceof Error ? err.message : 'Error al transcribir audio.' });
    }
  });

  // Document extraction endpoint for integrating PDFs/docs into browser memory
  app.post('/api/extract-file', async (req, res) => {
    const body = (req.body || {}) as { base64?: unknown; mimeType?: unknown; fileName?: unknown };
    const base64 = typeof body.base64 === 'string' ? body.base64 : '';
    const mimeType = typeof body.mimeType === 'string' ? body.mimeType : 'application/pdf';
    const fileName = typeof body.fileName === 'string' ? body.fileName : 'documento';
    if (!base64) {
      res.status(400).json({ error: 'Falta contenido de archivo.' });
      return;
    }
    try {
      const extractedText = await extractDocumentTextWithGemini(base64, mimeType, fileName);
      res.json({ extractedText });
    } catch (err) {
      res.status(500).json({ error: err instanceof Error ? err.message : 'Error al procesar archivo.' });
    }
  });

  const server = http.createServer(app);
  const wss = new WebSocketServer({ server, path: '/api/azasel-live' });
  attachAzaselLiveWebSocket(wss);

  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`GAMETA + Azasel IA Browser server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
