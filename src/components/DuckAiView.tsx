import { useState, useRef, useEffect } from 'react';
import { Send, Trash2, ShieldCheck, Globe, Loader2 } from 'lucide-react';
import type { ChatMessage, DuckAiPersona } from '../types/browser';

interface DuckAiViewProps {
  messages: ChatMessage[];
  persona: DuckAiPersona;
  memoryContext?: string;
  activePageContext?: { title: string; url: string; content: string } | null;
  onChangePersona: (p: DuckAiPersona) => void;
  onSetMessages: React.Dispatch<React.SetStateAction<ChatMessage[]>>;
  onClearChat: () => void;
}

const PERSONA_OPTIONS: Array<{ id: DuckAiPersona; label: string; hint: string }> = [
  { id: 'duck-ai', label: 'Duck.ai Privado', hint: 'Chat anónimo directo sin historial en la nube' },
  { id: 'muse-architect', label: 'Muse (SOUL.md)', hint: 'Compañero técnico directo de arquitectura y código' },
  { id: 'privacy-researcher', label: 'Analista Privacidad', hint: 'Auditoría de rastreadores, cookies y seguridad web' },
];

export default function DuckAiView({
  messages,
  persona,
  memoryContext,
  activePageContext,
  onChangePersona,
  onSetMessages,
  onClearChat,
}: DuckAiViewProps) {
  const [input, setInput] = useState('');
  const [includePage, setIncludePage] = useState(Boolean(activePageContext));
  const [isStreaming, setIsStreaming] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isStreaming]);

  const sendMessage = async (textOverride?: string) => {
    const content = (textOverride ?? input).trim();
    if (!content || isStreaming) return;

    setErrorMsg(null);
    if (!textOverride) setInput('');

    const userMsg: ChatMessage = {
      id: `usr-${Date.now()}`,
      role: 'user',
      content,
      persona,
      createdAt: Date.now(),
    };

    const assistantId = `ast-${Date.now() + 1}`;
    const assistantPlaceholder: ChatMessage = {
      id: assistantId,
      role: 'assistant',
      content: '',
      persona,
      createdAt: Date.now(),
    };

    const nextMessages = [...messages, userMsg];
    onSetMessages([...nextMessages, assistantPlaceholder]);
    setIsStreaming(true);

    try {
      const response = await fetch('/api/duck-ai', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: nextMessages,
          persona,
          memoryContext,
          pageContext: includePage && activePageContext ? activePageContext : undefined,
        }),
      });

      if (!response.ok || !response.body) {
        const errBody = await response.json().catch(() => ({}));
        throw new Error((errBody as { error?: string }).error || 'No se pudo conectar con Duck.ai.');
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n\n');
        buffer = lines.pop() || '';

        for (const line of lines) {
          if (!line.startsWith('data: ')) continue;
          const payload = JSON.parse(line.slice(6)) as { type: string; text?: string; error?: string };
          if (payload.type === 'chunk' && payload.text) {
            onSetMessages((prev) =>
              prev.map((m) => (m.id === assistantId ? { ...m, content: m.content + payload.text } : m))
            );
          } else if (payload.type === 'error') {
            throw new Error(payload.error || 'Error durante la respuesta de Duck.ai');
          }
        }
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Error al enviar el mensaje.';
      setErrorMsg(message);
      onSetMessages((prev) => prev.filter((m) => m.id !== assistantId || m.content.trim().length > 0));
    } finally {
      setIsStreaming(false);
    }
  };

  return (
    <div className="h-full flex flex-col max-w-4xl mx-auto px-6 py-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-slate-200 dark:border-slate-800">
        <div>
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-5 w-5 text-[#DE5833]" />
            <h1 className="text-lg font-bold text-slate-900 dark:text-white">
              Duck.ai · Chat Privado Anonimizado
            </h1>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Sin cuenta requerida · Tus conversaciones no se guardan ni entrenan modelos externos.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-800">
            {PERSONA_OPTIONS.map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => onChangePersona(opt.id)}
                title={opt.hint}
                className={`px-2.5 py-1.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                  persona === opt.id
                    ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          {messages.length > 0 && (
            <button
              type="button"
              onClick={onClearChat}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span>Limpiar</span>
            </button>
          )}
        </div>
      </div>

      {/* Messages Feed */}
      <div className="flex-1 overflow-y-auto py-5 space-y-4">
        {messages.length === 0 ? (
          <div className="py-10 text-center space-y-4 max-w-xl mx-auto">
            <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              {PERSONA_OPTIONS.find((p) => p.id === persona)?.hint}. Escribe tu consulta abajo para comenzar de forma privada.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-left">
              {[
                '¿Cómo bloquea un navegador los rastreadores y el fingerprinting?',
                'Explícame la arquitectura del Microsoft Copilot SDK y Muse',
                'Dame 5 consejos prácticos para navegar sin anuncios ni cookies',
                'Ayúdame a redactar una política de privacidad limpia para mi app',
              ].map((prompt) => (
                <button
                  key={prompt}
                  type="button"
                  onClick={() => sendMessage(prompt)}
                  className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#161D26] hover:border-[#DE5833] text-xs text-slate-700 dark:text-slate-300 transition-colors"
                >
                  {prompt}
                </button>
              ))}
            </div>
          </div>
        ) : (
          messages.map((msg) => (
            <div
              key={msg.id}
              className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              <div
                className={`max-w-[85%] rounded-xl px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap ${
                  msg.role === 'user'
                    ? 'bg-[#DE5833] text-white'
                    : 'bg-white dark:bg-[#161D26] border border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-200'
                }`}
              >
                {msg.content || (isStreaming ? 'Escribiendo respuesta privada...' : '')}
              </div>
            </div>
          ))
        )}
        {errorMsg && (
          <div className="p-3 rounded-lg border border-red-200 dark:border-red-900/60 bg-red-50 dark:bg-red-950/30 text-xs text-red-700 dark:text-red-300">
            {errorMsg}
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      {/* Composer */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          sendMessage();
        }}
        className="pt-3 border-t border-slate-200 dark:border-slate-800 space-y-2"
      >
        {activePageContext && (
          <label className="inline-flex items-center gap-2 text-xs text-slate-600 dark:text-slate-400 cursor-pointer">
            <input
              type="checkbox"
              checked={includePage}
              onChange={(e) => setIncludePage(e.target.checked)}
              className="h-3.5 w-3.5 accent-[#DE5833]"
            />
            <Globe className="h-3.5 w-3.5" />
            <span className="truncate max-w-md">
              Adjuntar contexto limpio de: {activePageContext.title}
            </span>
          </label>
        )}

        <div className="flex items-center gap-2">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Escribe en Duck.ai de forma anónima..."
            className="flex-1 px-4 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#161D26] text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-[#DE5833]"
          />
          <button
            type="submit"
            disabled={isStreaming || !input.trim()}
            className="px-4 py-2.5 rounded-xl bg-[#DE5833] hover:bg-[#c84b28] disabled:opacity-50 text-white text-xs font-semibold transition-colors inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
          >
            {isStreaming ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
            <span>Enviar</span>
          </button>
        </div>
      </form>
    </div>
  );
}
