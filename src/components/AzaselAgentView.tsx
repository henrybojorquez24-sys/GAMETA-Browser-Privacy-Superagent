import { useState, useRef, useEffect, useCallback } from 'react';
import {
  Mic,
  MicOff,
  Volume2,
  VolumeX,
  Send,
  FileUp,
  Bot,
  ShieldCheck,
  ExternalLink,
  Loader2,
  Play,
  Square,
  Brain,
  Search,
  Table2,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react';
import type {
  AgentStepEvent,
  AgentTableData,
  AzaselVoiceName,
  GametaMission,
  IntegratedFile,
} from '../types/browser';
import { AZASEL_AVATAR_VIDEO_URL } from '../data/initialMemory';

interface AzaselAgentViewProps {
  missions: GametaMission[];
  isRunning: boolean;
  autoOpenTabs: boolean;
  memoryContext: string;
  integratedAudioFiles: IntegratedFile[];
  injectedAudioFile: IntegratedFile | null;
  activePageContext?: { title: string; url: string; content: string } | null;
  onRunAzaselMission: (prompt: string) => Promise<string | null>;
  onOpenUrlInTab: (url: string, title?: string) => void;
  onTriggerFileUpload: () => void;
  onOpenMemory: () => void;
  onClearInjectedAudio: () => void;
}

const VOICE_OPTIONS: Array<{ id: AzaselVoiceName; label: string }> = [
  { id: 'Fenrir', label: 'Azasel Táctica (Fenrir)' },
  { id: 'Charon', label: 'Azasel Grave (Charon)' },
  { id: 'Kore', label: 'Aria / Clara (Kore)' },
  { id: 'Zephyr', label: 'Cálida (Zephyr)' },
  { id: 'Puck', label: 'Dinámica (Puck)' },
];

const AZASEL_PRESETS = [
  'Azasel, resume los proyectos activos en mi Memoria Integrada (Sistemobile, SXcore, WELFT y NAVE xpace).',
  'Busca en DuckDuckGo noticias recientes de seguridad web sin anuncios y dímelo por voz.',
  'Compara el estado actual de mis nodos del ecosistema SXcaner en una tabla.',
];

function float32ToPcm16Base64(float32: Float32Array): string {
  const int16 = new Int16Array(float32.length);
  for (let i = 0; i < float32.length; i++) {
    const s = Math.max(-1, Math.min(1, float32[i]));
    int16[i] = s < 0 ? s * 0x8000 : s * 0x7fff;
  }
  const bytes = new Uint8Array(int16.buffer);
  let binary = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  return btoa(binary);
}

function pcm16Base64ToFloat32(base64: string): Float32Array {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  const int16 = new Int16Array(bytes.buffer);
  const float32 = new Float32Array(int16.length);
  for (let i = 0; i < int16.length; i++) {
    float32[i] = int16[i] / 32768;
  }
  return float32;
}

function AzaselTable({ table }: { table: AgentTableData }) {
  if (!table.columns.length) return null;
  return (
    <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#161D26] overflow-hidden">
      <div className="px-3.5 py-2 border-b border-slate-200 dark:border-slate-800 flex items-center gap-2 bg-slate-50 dark:bg-slate-900/50">
        <Table2 className="h-3.5 w-3.5 text-[#DE5833]" />
        <span className="text-xs font-semibold text-slate-900 dark:text-white">{table.title}</span>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse text-xs">
          <thead>
            <tr className="border-b border-slate-200 dark:border-slate-800">
              {table.columns.map((c, idx) => (
                <th key={idx} className="px-3 py-2 font-semibold text-slate-700 dark:text-slate-200">
                  {c}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
            {table.rows.map((row, rIdx) => (
              <tr key={rIdx}>
                {row.map((cell, cIdx) => (
                  <td key={cIdx} className="px-3 py-2 text-slate-700 dark:text-slate-300">
                    {cell}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export default function AzaselAgentView({
  missions,
  isRunning,
  memoryContext,
  integratedAudioFiles,
  injectedAudioFile,
  activePageContext,
  onRunAzaselMission,
  onOpenUrlInTab,
  onTriggerFileUpload,
  onOpenMemory,
  onClearInjectedAudio,
}: AzaselAgentViewProps) {
  const [prompt, setPrompt] = useState('');
  const [voiceName, setVoiceName] = useState<AzaselVoiceName>('Fenrir');
  const [autoSpeakTts, setAutoSpeakTts] = useState(true);
  const [videoAudioOn, setVideoAudioOn] = useState(false);

  // Live Voice WebSocket State
  const [liveStatus, setLiveStatus] = useState<'idle' | 'connecting' | 'connected' | 'error'>('idle');
  const [liveError, setLiveError] = useState<string | null>(null);
  const [liveInputText, setLiveInputText] = useState('');
  const [liveOutputText, setLiveOutputText] = useState('');
  const [liveToolNote, setLiveToolNote] = useState('');
  const [isAvatarSpeaking, setIsAvatarSpeaking] = useState(false);

  // Injected Audio State
  const [selectedAudioId, setSelectedAudioId] = useState<string>('');
  const [isTranscribingAudio, setIsTranscribingAudio] = useState(false);

  const videoRef = useRef<HTMLVideoElement>(null);
  const ttsAudioRef = useRef<HTMLAudioElement | null>(null);
  const injectedAudioRef = useRef<HTMLAudioElement | null>(null);

  const wsRef = useRef<WebSocket | null>(null);
  const inputCtxRef = useRef<AudioContext | null>(null);
  const outputCtxRef = useRef<AudioContext | null>(null);
  const micStreamRef = useRef<MediaStream | null>(null);
  const processorRef = useRef<ScriptProcessorNode | null>(null);
  const nextStartTimeRef = useRef<number>(0);
  const activeSourcesRef = useRef<Set<AudioBufferSourceNode>>(new Set());
  const isLiveActiveRef = useRef(false);

  useEffect(() => {
    if (injectedAudioFile) {
      setSelectedAudioId(injectedAudioFile.id);
    }
  }, [injectedAudioFile]);

  const stopLiveVoice = useCallback(() => {
    isLiveActiveRef.current = false;
    try {
      wsRef.current?.send(JSON.stringify({ type: 'close' }));
    } catch {
      // ignore
    }
    wsRef.current?.close();
    wsRef.current = null;

    processorRef.current?.disconnect();
    processorRef.current = null;

    micStreamRef.current?.getTracks().forEach((t) => t.stop());
    micStreamRef.current = null;

    void inputCtxRef.current?.close();
    inputCtxRef.current = null;

    for (const src of activeSourcesRef.current) {
      try {
        src.stop();
      } catch {
        // ignore
      }
    }
    activeSourcesRef.current.clear();
    nextStartTimeRef.current = 0;

    void outputCtxRef.current?.close();
    outputCtxRef.current = null;

    setLiveStatus('idle');
    setIsAvatarSpeaking(false);
  }, []);

  useEffect(() => {
    return () => {
      stopLiveVoice();
      ttsAudioRef.current?.pause();
      injectedAudioRef.current?.pause();
    };
  }, [stopLiveVoice]);

  const playWavBase64 = useCallback(async (base64: string) => {
    ttsAudioRef.current?.pause();
    const audio = new Audio(`data:audio/wav;base64,${base64}`);
    ttsAudioRef.current = audio;
    audio.onplay = () => {
      setIsAvatarSpeaking(true);
      void videoRef.current?.play();
    };
    audio.onended = () => setIsAvatarSpeaking(false);
    audio.onerror = () => setIsAvatarSpeaking(false);
    await audio.play();
  }, []);

  const speakWithAzaselTts = useCallback(
    async (text: string) => {
      try {
        const res = await fetch('/api/azasel-tts', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            text,
            voiceName,
            style: 'Voz firme, segura y clara en español',
          }),
        });
        const data = (await res.json()) as { audioBase64?: string; error?: string };
        if (res.ok && data.audioBase64) {
          await playWavBase64(data.audioBase64);
        }
      } catch {
        // Silent fallback if TTS unavailable
      }
    },
    [playWavBase64, voiceName]
  );

  const schedulePcmPlayback = useCallback((base64Pcm: string) => {
    const ctx = outputCtxRef.current;
    if (!ctx) return;

    const float32 = pcm16Base64ToFloat32(base64Pcm);
    const buffer = ctx.createBuffer(1, float32.length, 24000);
    buffer.getChannelData(0).set(float32);

    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.connect(ctx.destination);

    const now = ctx.currentTime;
    const startTime = Math.max(now + 0.02, nextStartTimeRef.current);
    source.start(startTime);
    nextStartTimeRef.current = startTime + buffer.duration;

    activeSourcesRef.current.add(source);
    setIsAvatarSpeaking(true);
    source.onended = () => {
      activeSourcesRef.current.delete(source);
      if (activeSourcesRef.current.size === 0) {
        setIsAvatarSpeaking(false);
      }
    };
  }, []);

  const startLiveVoice = async () => {
    if (liveStatus === 'connected' || liveStatus === 'connecting') {
      stopLiveVoice();
      return;
    }

    setLiveError(null);
    setLiveInputText('');
    setLiveOutputText('');
    setLiveToolNote('');
    setLiveStatus('connecting');

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      micStreamRef.current = stream;

      const inputCtx = new AudioContext({ sampleRate: 16000 });
      const outputCtx = new AudioContext({ sampleRate: 24000 });
      inputCtxRef.current = inputCtx;
      outputCtxRef.current = outputCtx;
      nextStartTimeRef.current = 0;

      const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const ws = new WebSocket(`${protocol}//${window.location.host}/api/azasel-live`);
      wsRef.current = ws;

      ws.onopen = () => {
        ws.send(
          JSON.stringify({
            type: 'init',
            voiceName,
            memoryContext,
          })
        );
      };

      ws.onmessage = (event) => {
        const msg = JSON.parse(event.data) as {
          type: string;
          data?: string;
          text?: string;
          error?: string;
        };

        if (msg.type === 'ready') {
          isLiveActiveRef.current = true;
          setLiveStatus('connected');

          const source = inputCtx.createMediaStreamSource(stream);
          const processor = inputCtx.createScriptProcessor(4096, 1, 1);
          processorRef.current = processor;
          source.connect(processor);
          processor.connect(inputCtx.destination);

          processor.onaudioprocess = (e) => {
            if (!isLiveActiveRef.current || ws.readyState !== WebSocket.OPEN) return;
            const pcmBase64 = float32ToPcm16Base64(e.inputBuffer.getChannelData(0));
            ws.send(JSON.stringify({ type: 'audio', audio: pcmBase64 }));
          };
        } else if (msg.type === 'audio' && msg.data) {
          schedulePcmPlayback(msg.data);
        } else if (msg.type === 'input_transcript' && msg.text) {
          setLiveInputText((prev) => `${prev} ${msg.text}`.trim());
        } else if (msg.type === 'output_transcript' && msg.text) {
          setLiveOutputText((prev) => `${prev} ${msg.text}`.trim());
        } else if (msg.type === 'tool' && msg.text) {
          setLiveToolNote(msg.text);
        } else if (msg.type === 'interrupted') {
          for (const src of activeSourcesRef.current) {
            try {
              src.stop();
            } catch {
              // ignore
            }
          }
          activeSourcesRef.current.clear();
          nextStartTimeRef.current = 0;
          setIsAvatarSpeaking(false);
        } else if (msg.type === 'error') {
          setLiveError(msg.error || 'Error en sesión de voz en vivo.');
          stopLiveVoice();
        } else if (msg.type === 'closed') {
          stopLiveVoice();
        }
      };

      ws.onerror = () => {
        setLiveError('No se pudo conectar el canal de voz en vivo con Azasel IA.');
        stopLiveVoice();
      };
    } catch (err) {
      setLiveError(
        err instanceof Error
          ? `Micrófono o audio no disponible: ${err.message}`
          : 'Permiso de micrófono denegado.'
      );
      stopLiveVoice();
    }
  };

  const handleSubmitTextMission = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = prompt.trim();
    if (!trimmed || isRunning) return;
    setPrompt('');

    if (liveStatus === 'connected' && wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({ type: 'text', text: trimmed }));
      setLiveInputText(trimmed);
      return;
    }

    const finalAnswer = await onRunAzaselMission(trimmed);
    if (autoSpeakTts && finalAnswer) {
      await speakWithAzaselTts(finalAnswer);
    }
  };

  const handlePlayInjectedAudio = async (file: IntegratedFile, askAzaselToRespond: boolean) => {
    if (!file.mediaUrl) return;
    injectedAudioRef.current?.pause();
    const audio = new Audio(file.mediaUrl);
    injectedAudioRef.current = audio;
    audio.onplay = () => {
      setIsAvatarSpeaking(true);
      void videoRef.current?.play();
    };
    audio.onended = () => setIsAvatarSpeaking(false);
    await audio.play();

    if (askAzaselToRespond && file.mediaUrl.startsWith('data:')) {
      setIsTranscribingAudio(true);
      try {
        const [meta, base64] = file.mediaUrl.split(',');
        const mimeMatch = meta.match(/data:([^;]+);/);
        const mimeType = mimeMatch ? mimeMatch[1] : file.mimeType || 'audio/mp3';
        const res = await fetch('/api/azasel-transcribe', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ audioBase64: base64, mimeType }),
        });
        const data = (await res.json()) as { transcript?: string };
        if (res.ok && data.transcript) {
          const reply = await onRunAzaselMission(
            `El usuario reprodujo el audio "${file.name}" con contenido: "${data.transcript}". Responde y ejecuta lo que pide.`
          );
          if (autoSpeakTts && reply) {
            await speakWithAzaselTts(reply);
          }
        }
      } finally {
        setIsTranscribingAudio(false);
      }
    }
  };

  const selectedAudio =
    integratedAudioFiles.find((f) => f.id === selectedAudioId) || integratedAudioFiles[0] || null;

  return (
    <div className="max-w-6xl mx-auto px-6 py-6 grid grid-cols-1 lg:grid-cols-12 gap-6">
      {/* Left Column: Azasel Video Avatar + Live Voice Controls */}
      <section className="lg:col-span-5 space-y-4">
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-[#0B0F14] overflow-hidden shadow-lg">
          <div className="px-4 py-3 border-b border-slate-800 flex items-center justify-between">
            <div>
              <h1 className="text-base font-bold text-white flex items-center gap-2">
                <Bot className="h-4 w-4 text-[#DE5833]" />
                <span>Azasel IA · Avatar en Vivo</span>
              </h1>
              <p className="text-[11px] text-slate-400">
                Superagente navegador · Memoria integrada activa
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                const next = !videoAudioOn;
                setVideoAudioOn(next);
                if (videoRef.current) videoRef.current.muted = !next;
              }}
              className="h-8 w-8 rounded-lg flex items-center justify-center text-slate-300 hover:bg-slate-800 transition-colors"
              title={videoAudioOn ? 'Silenciar audio nativo del video' : 'Activar audio original del video'}
              aria-label="Audio original del video"
            >
              {videoAudioOn ? <Volume2 className="h-4 w-4 text-[#DE5833]" /> : <VolumeX className="h-4 w-4" />}
            </button>
          </div>

          {/* Live Video Frame */}
          <div className="relative aspect-[9/12] max-h-[430px] w-full bg-black flex items-center justify-center overflow-hidden">
            <video
              ref={videoRef}
              src={AZASEL_AVATAR_VIDEO_URL}
              autoPlay
              loop
              muted={!videoAudioOn}
              playsInline
              className="h-full w-full object-cover object-center"
            />
            <div className="absolute inset-x-0 bottom-0 p-4 bg-gradient-to-t from-black via-black/75 to-transparent space-y-2">
              <div className="flex items-center justify-between text-xs text-slate-200">
                <span className="font-semibold">
                  {liveStatus === 'connected'
                    ? 'Voz en vivo conectada (Gemini Live)'
                    : isAvatarSpeaking
                    ? 'Azasel IA hablando...'
                    : 'En espera · Listo para voz o texto'}
                </span>
                <span className="font-mono text-[11px] text-amber-300">
                  {voiceName}
                </span>
              </div>

              {(liveInputText || liveOutputText || liveToolNote) && (
                <div className="p-2.5 rounded-lg bg-black/75 border border-white/15 text-xs space-y-1 max-h-28 overflow-y-auto">
                  {liveInputText && (
                    <p className="text-slate-300">
                      <strong className="text-white">Tú:</strong> {liveInputText}
                    </p>
                  )}
                  {liveToolNote && <p className="text-amber-300 font-mono text-[11px]">{liveToolNote}</p>}
                  {liveOutputText && (
                    <p className="text-emerald-300">
                      <strong className="text-white">Azasel:</strong> {liveOutputText}
                    </p>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Voice Controls */}
          <div className="p-4 space-y-3 bg-[#10161F] text-slate-100">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => void startLiveVoice()}
                className={`flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold transition-colors ${
                  liveStatus === 'connected'
                    ? 'bg-red-600 hover:bg-red-700 text-white'
                    : 'bg-[#DE5833] hover:bg-[#c84b28] text-white'
                }`}
              >
                {liveStatus === 'connecting' ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : liveStatus === 'connected' ? (
                  <MicOff className="h-4 w-4" />
                ) : (
                  <Mic className="h-4 w-4" />
                )}
                <span>
                  {liveStatus === 'connecting'
                    ? 'Conectando voz en vivo...'
                    : liveStatus === 'connected'
                    ? 'Detener voz en vivo'
                    : 'Activar Voz en Vivo'}
                </span>
              </button>

              <button
                type="button"
                onClick={onOpenMemory}
                className="inline-flex items-center gap-1.5 px-3 py-2.5 rounded-xl border border-slate-700 hover:bg-slate-800 text-xs font-medium text-slate-200 transition-colors"
                title="Ver memoria integrada"
              >
                <Brain className="h-4 w-4 text-amber-300" />
                <span>Memoria</span>
              </button>
            </div>

            {liveError && (
              <div className="p-2.5 rounded-lg bg-red-950/60 border border-red-800 text-xs text-red-200">
                {liveError}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
              <div>
                <label className="block text-[11px] text-slate-400 mb-1">Voz del avatar Azasel</label>
                <select
                  value={voiceName}
                  onChange={(e) => setVoiceName(e.target.value as AzaselVoiceName)}
                  className="w-full px-2.5 py-1.5 rounded-lg border border-slate-700 bg-slate-900 text-xs text-white focus:outline-none focus:border-[#DE5833]"
                >
                  {VOICE_OPTIONS.map((v) => (
                    <option key={v.id} value={v.id}>
                      {v.label}
                    </option>
                  ))}
                </select>
              </div>

              <label className="flex items-center gap-2 text-xs text-slate-300 cursor-pointer self-end pb-1.5">
                <input
                  type="checkbox"
                  checked={autoSpeakTts}
                  onChange={(e) => setAutoSpeakTts(e.target.checked)}
                  className="h-4 w-4 accent-[#DE5833]"
                />
                <span>Hablar respuestas (TTS)</span>
              </label>
            </div>

            {/* Voice File Injector */}
            <div className="pt-2 border-t border-slate-800 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-slate-300">
                  Inyectar archivo de voz al avatar
                </span>
                <button
                  type="button"
                  onClick={onTriggerFileUpload}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-amber-300 hover:underline"
                >
                  <FileUp className="h-3.5 w-3.5" />
                  <span>Subir audio / archivo</span>
                </button>
              </div>

              {selectedAudio ? (
                <div className="flex items-center gap-2">
                  <select
                    value={selectedAudio.id}
                    onChange={(e) => {
                      onClearInjectedAudio();
                      setSelectedAudioId(e.target.value);
                    }}
                    className="flex-1 min-w-0 px-2.5 py-1.5 rounded-lg border border-slate-700 bg-slate-900 text-xs text-white"
                  >
                    {integratedAudioFiles.map((f) => (
                      <option key={f.id} value={f.id}>
                        {f.name}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    disabled={isTranscribingAudio}
                    onClick={() => void handlePlayInjectedAudio(selectedAudio, true)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-white transition-colors shrink-0"
                  >
                    {isTranscribingAudio ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Play className="h-3.5 w-3.5 text-[#DE5833]" />
                    )}
                    <span>Inyectar</span>
                  </button>
                </div>
              ) : (
                <p className="text-[11px] text-slate-400">
                  Sube un archivo `.mp3`, `.wav`, `.ogg` o `.webm` con el botón “Integrar archivo” para reproducirlo y procesarlo desde el avatar.
                </p>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Right Column: Azasel Autonomous Superagent Console */}
      <section className="lg:col-span-7 flex flex-col rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#161D26] overflow-hidden min-h-[560px]">
        <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              Consola de Superagente Navegador · Azasel IA
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Busca en DuckDuckGo sin anuncios, navega con memoria del ecosistema y responde por voz.
            </p>
          </div>
          {activePageContext && (
            <button
              type="button"
              disabled={isRunning}
              onClick={async () => {
                const ans = await onRunAzaselMission(
                  `Analiza la pestaña activa (${activePageContext.url}) usando mi memoria del navegador y resúmelo en español.`
                );
                if (autoSpeakTts && ans) await speakWithAzaselTts(ans);
              }}
              className="text-xs font-semibold text-[#DE5833] hover:underline"
            >
              Analizar pestaña abierta
            </button>
          )}
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {missions.length === 0 ? (
            <div className="space-y-4 py-4">
              <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/40 space-y-2">
                <p className="text-sm font-semibold text-slate-900 dark:text-white">
                  Azasel IA está conectado a tu memoria de navegador
                </p>
                <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                  Puedes hablarle con <strong>Activar Voz en Vivo</strong> o escribir una orden abajo. Azasel conoce tu arquitectura (`Sistemobile`, `MSNdigital`, `SXcore AI SDK`, `WELFT Studio`, `NAVE xpace`) y puede navegar por la web sin anuncios.
                </p>
              </div>

              <div className="space-y-2">
                <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  Órdenes rápidas para Azasel IA:
                </p>
                {AZASEL_PRESETS.map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={async () => {
                      const ans = await onRunAzaselMission(preset);
                      if (autoSpeakTts && ans) await speakWithAzaselTts(ans);
                    }}
                    className="w-full text-left p-3 rounded-xl border border-slate-200 dark:border-slate-800 hover:border-[#DE5833] text-xs text-slate-700 dark:text-slate-200 transition-colors"
                  >
                    {preset}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            missions.map((mission) => (
              <article
                key={mission.id}
                className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-900/40 space-y-3"
              >
                <div className="flex items-start justify-between gap-2 pb-2 border-b border-slate-200 dark:border-slate-800">
                  <p className="text-xs font-semibold text-slate-900 dark:text-white">{mission.prompt}</p>
                  {mission.finalAnswer && (
                    <button
                      type="button"
                      onClick={() => void speakWithAzaselTts(mission.finalAnswer)}
                      className="inline-flex items-center gap-1 px-2 py-1 rounded-md border border-slate-200 dark:border-slate-700 text-[11px] font-medium text-slate-700 dark:text-slate-200 hover:border-[#DE5833] shrink-0"
                    >
                      <Volume2 className="h-3 w-3 text-[#DE5833]" />
                      <span>Escuchar</span>
                    </button>
                  )}
                </div>

                <ul className="space-y-1.5">
                  {mission.steps.map((s: AgentStepEvent) => (
                    <li key={s.id} className="flex items-start gap-2 text-xs text-slate-700 dark:text-slate-300">
                      {s.type === 'tool_call' ? (
                        <Search className="h-3.5 w-3.5 mt-0.5 text-[#DE5833] shrink-0" />
                      ) : s.type === 'ad_blocked' ? (
                        <ShieldCheck className="h-3.5 w-3.5 mt-0.5 text-emerald-600 shrink-0" />
                      ) : s.type === 'answer' ? (
                        <CheckCircle2 className="h-3.5 w-3.5 mt-0.5 text-emerald-600 shrink-0" />
                      ) : s.type === 'error' ? (
                        <AlertCircle className="h-3.5 w-3.5 mt-0.5 text-red-500 shrink-0" />
                      ) : (
                        <Bot className="h-3.5 w-3.5 mt-0.5 text-slate-400 shrink-0" />
                      )}
                      <span>{s.title}</span>
                    </li>
                  ))}
                </ul>

                {mission.tables.map((t, i) => (
                  <AzaselTable key={i} table={t} />
                ))}

                {mission.finalAnswer && (
                  <div className="pt-2 border-t border-slate-200 dark:border-slate-800 text-xs md:text-sm text-slate-800 dark:text-slate-200 leading-relaxed whitespace-pre-wrap">
                    {mission.finalAnswer}
                  </div>
                )}

                {mission.sources.length > 0 && (
                  <div className="flex flex-wrap gap-2 pt-1">
                    {mission.sources.map((src) => (
                      <button
                        key={src.url}
                        type="button"
                        onClick={() => onOpenUrlInTab(src.url, src.title)}
                        className="inline-flex items-center gap-1 text-[11px] font-medium text-blue-700 dark:text-blue-400 hover:underline"
                      >
                        <ExternalLink className="h-3 w-3" />
                        <span className="truncate max-w-[220px]">{src.title}</span>
                      </button>
                    ))}
                  </div>
                )}
              </article>
            ))
          )}
        </div>

        <form
          onSubmit={(e) => void handleSubmitTextMission(e)}
          className="p-3.5 border-t border-slate-200 dark:border-slate-800 flex items-center gap-2 bg-white dark:bg-[#161D26]"
        >
          <input
            type="text"
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            placeholder={
              liveStatus === 'connected'
                ? 'Habla por micrófono o escribe a Azasel en vivo...'
                : 'Escribe una orden para Azasel IA (navegación, memoria o investigación)...'
            }
            className="flex-1 px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-xs md:text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-[#DE5833]"
          />
          {isAvatarSpeaking && (
            <button
              type="button"
              onClick={() => {
                ttsAudioRef.current?.pause();
                injectedAudioRef.current?.pause();
                setIsAvatarSpeaking(false);
              }}
              className="p-2 rounded-xl border border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
              title="Detener audio"
              aria-label="Detener audio"
            >
              <Square className="h-4 w-4" />
            </button>
          )}
          <button
            type="submit"
            disabled={isRunning || !prompt.trim()}
            className="px-4 py-2 rounded-xl bg-[#DE5833] hover:bg-[#c84b28] disabled:opacity-50 text-white text-xs font-semibold transition-colors inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
          >
            {isRunning ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
            <span>Enviar</span>
          </button>
        </form>
      </section>
    </div>
  );
}
