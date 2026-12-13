import { GoogleGenAI, Modality, Type } from '@google/genai';
import type { Content, FunctionDeclaration, FunctionResponse, LiveServerMessage, Part } from '@google/genai';
import type { WebSocket, WebSocketServer } from 'ws';
import type {
  AgentStepEvent,
  AgentTableData,
  AzaselVoiceName,
  ChatMessage,
  DuckAiPersona,
} from '../src/types/browser.ts';
import { browseAndStripAds, searchDuckDuckGo } from './privacyEngine.ts';

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY no está configurada en el servidor.');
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

// Live API & TTS require v1beta on @google/genai >= 3.0.0
let cachedV1BetaClient: GoogleGenAI | null = null;
function getV1BetaClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY no está configurada en el servidor.');
  }
  if (!cachedV1BetaClient) {
    cachedV1BetaClient = new GoogleGenAI({
      apiKey,
      apiVersion: 'v1beta',
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });
  }
  return cachedV1BetaClient;
}

function formatGeminiError(err: unknown): string {
  const message = err instanceof Error ? err.message : String(err);
  if (message.includes('403') || message.includes('PERMISSION_DENIED') || message.includes('API_KEY_INVALID')) {
    return 'Clave de Gemini API inválida o sin permisos. Verifica tu clave en Settings > Secrets.';
  }
  if (message.includes('429') || message.includes('RESOURCE_EXHAUSTED')) {
    return 'Límite de cuota alcanzado en la API de Gemini. Espera un momento o revisa tu plan en Settings > Secrets.';
  }
  return message || 'Error al comunicarse con el modelo Gemini.';
}

function getPersonaInstruction(persona: DuckAiPersona): string {
  if (persona === 'muse-architect') {
    return `Eres Muse, el asistente y compañero de arquitectura técnica integrado en el navegador privado GAMETA.
Principios de Muse (SOUL.md):
- Sé genuinamente útil y directo, sin halagos vacíos ni rodeos.
- Usa un lenguaje claro, técnico cuando haga falta y bien estructurado.
- Ofrece evaluaciones razonadas, código limpio y soluciones prácticas.
- Respeta la privacidad del usuario al máximo (cero rastreo, cero almacenamiento externo).
Responde en español salvo que el usuario escriba en otro idioma.`;
  }
  if (persona === 'privacy-researcher') {
    return `Eres el analista de privacidad y ciberseguridad de Duck.ai en el navegador GAMETA.
Ayudas al usuario a auditar rastreadores, proteger su huella digital, entender políticas de privacidad y navegar de forma anónima.
Responde en español con claridad y precisión.`;
  }
  return `Eres Duck.ai dentro del navegador privado GAMETA (Protection. Privacy. Peace of mind).
Tu chat es anónimo y sin cuentas. Responde de forma clara, concisa, precisa y útil en español (o en el idioma del usuario).`;
}

export async function streamDuckAiChat(
  messages: ChatMessage[],
  persona: DuckAiPersona,
  pageContext: { title?: string; url?: string; content?: string } | undefined,
  memoryContext: string | undefined,
  onChunk: (text: string) => void
): Promise<void> {
  const ai = getGeminiClient();

  let systemInstruction = getPersonaInstruction(persona);
  if (memoryContext?.trim()) {
    systemInstruction += `\n\nMemoria integrada del navegador:\n${memoryContext.slice(0, 6000)}`;
  }
  if (pageContext?.url && pageContext?.content) {
    systemInstruction += `\n\nEl usuario está viendo actualmente esta página (ya limpia de anuncios y rastreadores):\nTítulo: ${pageContext.title || ''}\nURL: ${pageContext.url}\nExtracto:\n${pageContext.content.slice(0, 4000)}`;
  }

  const contents: Content[] = messages.map((m) => ({
    role: m.role === 'user' ? 'user' : 'model',
    parts: [{ text: m.content }],
  }));

  try {
    const stream = await ai.models.generateContentStream({
      model: 'gemini-4-hydrogen',
      contents,
      config: {
        systemInstruction,
      },
    });

    for await (const chunk of stream) {
      if (chunk.text) {
        onChunk(chunk.text);
      }
    }
  } catch (err) {
    throw new Error(formatGeminiError(err));
  }
}

const searchDuckDuckGoTool: FunctionDeclaration = {
  name: 'search_duckduckgo',
  description: 'Busca en la web de forma privada usando DuckDuckGo sin anuncios ni rastreo. Devuelve títulos, URLs limpias y resúmenes.',
  parameters: {
    type: Type.OBJECT,
    properties: {
      query: {
        type: Type.STRING,
        description: 'Consulta de búsqueda clara y específica.',
      },
    },
    required: ['query'],
  },
};

const browseAndStripAdsTool: FunctionDeclaration = {
  name: 'browse_and_strip_ads',
  description: 'Abre una URL en el motor de bloqueo de anuncios GAMETA, elimina scripts publicitarios/rastreadores y devuelve el texto limpio de la página.',
  parameters: {
    type: Type.OBJECT,
    properties: {
      url: {
        type: Type.STRING,
        description: 'URL completa (https://...) para leer sin anuncios.',
      },
    },
    required: ['url'],
  },
};

const emitComparisonTableTool: FunctionDeclaration = {
  name: 'emit_comparison_table',
  description: 'Genera una tabla estructurada de comparación, especificaciones o resumen para mostrar al usuario en el panel de GAMETA.',
  parameters: {
    type: Type.OBJECT,
    properties: {
      title: { type: Type.STRING, description: 'Título breve de la tabla.' },
      columns: {
        type: Type.ARRAY,
        items: { type: Type.STRING },
        description: 'Encabezados de columna.',
      },
      rows: {
        type: Type.ARRAY,
        items: {
          type: Type.ARRAY,
          items: { type: Type.STRING },
        },
        description: 'Filas de datos alineadas con las columnas.',
      },
    },
    required: ['title', 'columns', 'rows'],
  },
};

const openBrowserTabTool: FunctionDeclaration = {
  name: 'open_browser_tab',
  description: 'Abre automáticamente una pestaña limpia y sin anuncios en el navegador del usuario con una URL verificada.',
  parameters: {
    type: Type.OBJECT,
    properties: {
      url: { type: Type.STRING, description: 'URL verificada para abrir en una nueva pestaña.' },
      title: { type: Type.STRING, description: 'Título descriptivo para la pestaña.' },
    },
    required: ['url', 'title'],
  },
};

export async function runGametaSuperagent(
  userPrompt: string,
  options: {
    autoOpenTabs: boolean;
    agentIdentity?: 'gameta' | 'azasel';
    memoryContext?: string;
    currentPage?: { title?: string; url?: string; content?: string };
  },
  emit: (event: AgentStepEvent) => void
): Promise<void> {
  const ai = getGeminiClient();
  const isAzasel = options.agentIdentity === 'azasel';

  const makeEvent = (
    type: AgentStepEvent['type'],
    title: string,
    extra: Partial<AgentStepEvent> = {}
  ): AgentStepEvent => ({
    id: `evt-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    type,
    title,
    timestamp: Date.now(),
    ...extra,
  });

  emit(
    makeEvent(
      'status',
      isAzasel
        ? 'Azasel IA conectando memoria del navegador y herramientas autónomas'
        : 'GAMETA analizando objetivo y planificando herramientas'
    )
  );

  let systemInstruction = isAzasel
    ? `Eres Azasel IA, el superagente navegador inteligente integrado con avatar de video y voz en vivo dentro de GAMETA Browser y WELFT Studio (ecosistema SkanerAI / Sistemobile / MSNdigital / SXcore AI SDK).
Tu identidad y reglas:
1. Hablas en español claro, directo y natural (el usuario prefiere explicaciones en español y audio claro, sin rodeos ni inglés innecesario).
2. Tienes acceso directo a la Memoria Integrada del navegador (proyectos, nodos, arquitectura SkanerAI, enlaces de Sistemobile, Chromeium, WELFT Studio, ChaTLD SAI, SXcore AI SDK, etc.). Úsala cuando el usuario pregunte por su ecosistema o sus archivos integrados.
3. Usa search_duckduckgo y browse_and_strip_ads cuando necesites información web externa, bloqueando todos los anuncios y rastreadores.
4. Usa emit_comparison_table para presentar comparaciones o inventarios ordenados.
5. ${options.autoOpenTabs ? 'Puedes usar open_browser_tab para abrir sitios clave en nuevas pestañas del navegador.' : 'No llames a open_browser_tab salvo que se pida explícitamente.'}
6. Nunca inventes contraseñas ni credenciales; respeta el almacenamiento seguro.`
    : `Eres GAMETA, el superagente autónomo integrado en el navegador web privado GAMETA (impulsado por protección DuckDuckGo y bloqueo activo de anuncios).
Tu misión es ejecutar tareas de investigación, navegación y análisis web de manera autónoma para el usuario:
1. Usa search_duckduckgo para descubrir información real y actualizada sin rastreadores.
2. Usa browse_and_strip_ads sobre las 1-3 URLs más relevantes para leer el contenido real libre de anuncios y verificar hechos.
3. Si el usuario pide comparar opciones, precios, specs o resumir hallazgos estructurados, usa emit_comparison_table.
4. ${options.autoOpenTabs ? 'Si encuentras una página oficial o fuente principal excelente para el usuario, puedes usar open_browser_tab para abrirla en su navegador.' : 'El modo auto-abrir pestañas está desactivado, así que no llames a open_browser_tab salvo que se pida explícitamente.'}
5. Al final, entrega una respuesta clara, accionable y bien redactada en español citando las fuentes reales consultadas. No inventes URLs ni datos.`;

  if (options.memoryContext?.trim()) {
    systemInstruction += `\n\n--- MEMORIA INTEGRADA DEL NAVEGADOR ---\n${options.memoryContext.slice(0, 8000)}\n--- FIN DE MEMORIA ---`;
  }

  let contextualPrompt = userPrompt;
  if (options.currentPage?.url && options.currentPage?.content) {
    contextualPrompt += `\n\n[Contexto de la pestaña activa del usuario: "${options.currentPage.title || ''}" (${options.currentPage.url})]\n${options.currentPage.content.slice(0, 3000)}`;
  }

  const contents: Content[] = [{ role: 'user', parts: [{ text: contextualPrompt }] }];
  const tools = [
    {
      functionDeclarations: [
        searchDuckDuckGoTool,
        browseAndStripAdsTool,
        emitComparisonTableTool,
        openBrowserTabTool,
      ],
    },
  ];

  const MAX_STEPS = 6;

  try {
    for (let step = 0; step < MAX_STEPS; step++) {
      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents,
        config: {
          systemInstruction,
          tools,
        },
      });

      const modelContent = response.candidates?.[0]?.content;
      const calls = response.functionCalls;

      if (!calls || calls.length === 0) {
        const finalAnswer = response.text?.trim() || 'Misión completada.';
        emit(makeEvent('answer', 'Síntesis final completada', { detail: finalAnswer }));
        return;
      }

      if (modelContent) {
        contents.push(modelContent);
      }

      const responseParts: Part[] = [];

      for (const call of calls) {
        const name = call.name || 'unknown';
        const args = (call.args || {}) as Record<string, unknown>;

        if (name === 'search_duckduckgo') {
          const query = String(args.query || '');
          emit(makeEvent('tool_call', `Buscando en DuckDuckGo: "${query}"`, { toolName: name }));
          try {
            const searchRes = await searchDuckDuckGo(query);
            if (searchRes.blockedInSearch > 0) {
              emit(
                makeEvent('ad_blocked', `${searchRes.blockedInSearch} enlaces patrocinados/rastreadores filtrados en búsqueda`, {
                  blockedCount: searchRes.blockedInSearch,
                })
              );
            }
            emit(
              makeEvent('tool_result', `${searchRes.results.length} resultados orgánicos encontrados`, {
                toolName: name,
                detail: searchRes.results
                  .slice(0, 4)
                  .map((r) => `${r.title} (${r.displayUrl})`)
                  .join(' · '),
              })
            );
            responseParts.push({
              functionResponse: {
                id: call.id,
                name,
                response: {
                  instantAnswer: searchRes.instantAnswer,
                  results: searchRes.results.slice(0, 6).map((r) => ({
                    title: r.title,
                    url: r.url,
                    snippet: r.snippet,
                  })),
                },
              },
            });
          } catch (err) {
            responseParts.push({
              functionResponse: {
                id: call.id,
                name,
                response: { error: err instanceof Error ? err.message : 'Error de búsqueda' },
              },
            });
          }
        } else if (name === 'browse_and_strip_ads') {
          const targetUrl = String(args.url || '');
          emit(makeEvent('tool_call', `Abriendo sin anuncios: ${targetUrl}`, { toolName: name, url: targetUrl }));
          try {
            const page = await browseAndStripAds(targetUrl, 'strict');
            const blockedCount = page.blockedItems.length + page.strippedUrlParams;
            if (blockedCount > 0) {
              emit(
                makeEvent('ad_blocked', `${blockedCount} anuncios y rastreadores bloqueados en ${page.domain}`, {
                  blockedCount,
                  url: page.finalUrl,
                })
              );
            }
            emit(
              makeEvent('tool_result', `Página leída: ${page.title}`, {
                toolName: name,
                url: page.finalUrl,
                detail: `${page.blocks.length} bloques de contenido limpios extraídos en ${page.loadTimeMs} ms`,
              })
            );
            responseParts.push({
              functionResponse: {
                id: call.id,
                name,
                response: {
                  title: page.title,
                  finalUrl: page.finalUrl,
                  blockedCount,
                  plainText: page.plainText.slice(0, 6000),
                },
              },
            });
          } catch (err) {
            const errMsg = err instanceof Error ? err.message : 'No se pudo cargar la página';
            emit(makeEvent('tool_result', `No se pudo leer ${targetUrl}: ${errMsg}`, { toolName: name }));
            responseParts.push({
              functionResponse: {
                id: call.id,
                name,
                response: { error: errMsg },
              },
            });
          }
        } else if (name === 'emit_comparison_table') {
          const table: AgentTableData = {
            title: String(args.title || 'Tabla comparativa'),
            columns: Array.isArray(args.columns) ? args.columns.map(String) : [],
            rows: Array.isArray(args.rows)
              ? args.rows.map((r) => (Array.isArray(r) ? r.map(String) : [String(r)]))
              : [],
          };
          emit(makeEvent('table', table.title, { toolName: name, table }));
          responseParts.push({
            functionResponse: {
              id: call.id,
              name,
              response: { ok: true },
            },
          });
        } else if (name === 'open_browser_tab') {
          const url = String(args.url || '');
          const title = String(args.title || url);
          emit(makeEvent('open_tab', title, { toolName: name, url }));
          responseParts.push({
            functionResponse: {
              id: call.id,
              name,
              response: { opened: true, url, title },
            },
          });
        }
      }

      contents.push({ role: 'user', parts: responseParts });
    }

    emit(makeEvent('answer', 'Misión completada', { detail: 'Se alcanzó el límite de pasos autónomos para esta tarea.' }));
  } catch (err) {
    emit(makeEvent('error', formatGeminiError(err)));
  }
}

export async function synthesizeAzaselSpeech(
  text: string,
  voiceName: AzaselVoiceName = 'Fenrir',
  style = 'Voz firme, clara, segura y natural en español'
): Promise<{ audioBase64: string; mimeType: string }> {
  const ttsAi = getV1BetaClient();
  const cleanText = text.replace(/[*_`#]/g, '').trim().slice(0, 2200);
  if (!cleanText) {
    throw new Error('No hay texto para sintetizar.');
  }

  try {
    const response = await ttsAi.models.generateContent({
      model: 'gemini-3.8-flash-lite-tts',
      contents: [
        {
          role: 'user',
          parts: [
            {
              text: cleanText,
              speechMetadata: { style },
            },
          ],
        },
      ],
      config: {
        responseModalities: ['AUDIO'],
        speechConfig: {
          voiceConfig: {
            prebuiltVoiceConfig: { voiceName },
          },
        },
      },
    });

    const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
    if (!base64Audio) {
      throw new Error('El modelo de voz no devolvió datos de audio.');
    }
    return { audioBase64: base64Audio, mimeType: 'audio/wav' };
  } catch (err) {
    throw new Error(formatGeminiError(err));
  }
}

export async function transcribeAudioBase64(base64Data: string, mimeType: string): Promise<string> {
  const ai = getGeminiClient();
  try {
    const response = await ai.models.generateContent({
      model: 'gemini-3.5-transcribe',
      contents: {
        parts: [
          {
            inlineData: {
              mimeType,
              data: base64Data,
            },
          },
          { text: 'Transcribe con precisión el audio en español o en su idioma original.' },
        ],
      },
    });
    return response.text?.trim() || '';
  } catch (err) {
    throw new Error(formatGeminiError(err));
  }
}

export async function extractDocumentTextWithGemini(
  base64Data: string,
  mimeType: string,
  fileName: string
): Promise<string> {
  const ai = getGeminiClient();
  try {
    const response = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: {
        parts: [
          {
            inlineData: {
              mimeType,
              data: base64Data,
            },
          },
          {
            text: `Extrae y resume en español los hechos clave, arquitectura, nombres de proyectos, URLs y preferencias contenidos en el archivo "${fileName}" para integrarlos a la memoria del navegador. Omite contraseñas o PINs si existiera alguno.`,
          },
        ],
      },
    });
    return response.text?.trim() || '';
  } catch (err) {
    throw new Error(formatGeminiError(err));
  }
}

export function attachAzaselLiveWebSocket(wss: WebSocketServer): void {
  wss.on('connection', (clientWs: WebSocket) => {
    let session: Awaited<ReturnType<GoogleGenAI['live']['connect']>> | null = null;
    let isClosing = false;

    const sendSafe = (payload: Record<string, unknown>) => {
      if (clientWs.readyState === 1) {
        clientWs.send(JSON.stringify(payload));
      }
    };

    clientWs.on('message', async (raw) => {
      try {
        const msg = JSON.parse(raw.toString()) as {
          type?: string;
          voiceName?: AzaselVoiceName;
          memoryContext?: string;
          audio?: string;
          text?: string;
        };

        if (msg.type === 'init') {
          if (session) {
            try {
              session.close();
            } catch {
              // ignore
            }
          }
          const liveAi = getV1BetaClient();
          const voiceName: AzaselVoiceName = msg.voiceName || 'Fenrir';
          const memBlock = msg.memoryContext ? `\n\nMemoria del navegador:\n${msg.memoryContext.slice(0, 5000)}` : '';

          session = await liveAi.live.connect({
            model: 'gemini-4-live',
            config: {
              responseModalities: [Modality.AUDIO],
              speechConfig: {
                voiceConfig: {
                  prebuiltVoiceConfig: { voiceName },
                },
              },
              inputAudioTranscription: {},
              outputAudioTranscription: {},
              tools: [
                {
                  functionDeclarations: [searchDuckDuckGoTool, browseAndStripAdsTool],
                },
              ],
              systemInstruction: `Eres Azasel IA, el superagente navegador con avatar de video y voz en vivo dentro de GAMETA Browser y WELFT Studio.
Responde siempre en español claro, directo y natural. Puedes buscar en DuckDuckGo y leer páginas web sin anuncios cuando el usuario te lo pida por voz.${memBlock}`,
            },
            callbacks: {
              onopen: () => {
                sendSafe({ type: 'ready', voiceName });
              },
              onmessage: async (message: LiveServerMessage) => {
                const content = message.serverContent;
                if (content?.inputTranscription?.text) {
                  sendSafe({ type: 'input_transcript', text: content.inputTranscription.text });
                }
                if (content?.outputTranscription?.text) {
                  sendSafe({ type: 'output_transcript', text: content.outputTranscription.text });
                }
                if (content?.interrupted) {
                  sendSafe({ type: 'interrupted' });
                }
                for (const part of content?.modelTurn?.parts ?? []) {
                  if (part.inlineData?.data) {
                    sendSafe({ type: 'audio', data: part.inlineData.data });
                  }
                }
                if (message.toolCall?.functionCalls?.length && session) {
                  const responses: FunctionResponse[] = [];
                  for (const call of message.toolCall.functionCalls) {
                    const args = (call.args || {}) as Record<string, unknown>;
                    if (call.name === 'search_duckduckgo') {
                      const q = String(args.query || '');
                      sendSafe({ type: 'tool', text: `Azasel buscando en DuckDuckGo: ${q}` });
                      const sr = await searchDuckDuckGo(q).catch((e) => ({ error: String(e) }));
                      responses.push({
                        id: call.id,
                        name: call.name,
                        response: 'error' in sr ? { error: sr.error } : { query: sr.query, results: sr.results },
                      });
                    } else if (call.name === 'browse_and_strip_ads') {
                      const u = String(args.url || '');
                      sendSafe({ type: 'tool', text: `Azasel abriendo sin anuncios: ${u}` });
                      const pg = await browseAndStripAds(u, 'strict').catch((e) => ({ error: String(e) }));
                      responses.push({
                        id: call.id,
                        name: call.name,
                        response:
                          'plainText' in pg
                            ? { title: pg.title, plainText: pg.plainText.slice(0, 3500) }
                            : { error: pg.error },
                      });
                    }
                  }
                  if (responses.length > 0) {
                    session.sendToolResponse({ functionResponses: responses });
                  }
                }
              },
              onerror: (e) => {
                if (!isClosing) {
                  sendSafe({ type: 'error', error: e instanceof Error ? e.message : 'Error en sesión de voz en vivo' });
                }
              },
              onclose: () => {
                if (!isClosing) {
                  sendSafe({ type: 'closed' });
                }
              },
            },
          });
        } else if (msg.type === 'audio' && msg.audio && session) {
          session.sendRealtimeInput({
            audio: { data: msg.audio, mimeType: 'audio/pcm;rate=16000' },
          });
        } else if (msg.type === 'text' && msg.text && session) {
          session.sendRealtimeInput({ text: msg.text });
        } else if (msg.type === 'close') {
          isClosing = true;
          session?.close();
          session = null;
        }
      } catch (err) {
        sendSafe({ type: 'error', error: formatGeminiError(err) });
      }
    });

    clientWs.on('close', () => {
      isClosing = true;
      try {
        session?.close();
      } catch {
        // ignore
      }
      session = null;
    });
  });
}
