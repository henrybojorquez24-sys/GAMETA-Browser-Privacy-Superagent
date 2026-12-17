import { useState } from 'react';
import { Search, Bot, ShieldCheck, PlaySquare, Globe, BookOpen, Code2, ArrowRight, Sparkles, Mic, Brain, FileUp, Layers, Mail, Cloud, Smartphone } from 'lucide-react';
import type { BookmarkItem, PrivacyStats } from '../types/browser';

interface BrowserHomeViewProps {
  stats: PrivacyStats;
  bookmarks: BookmarkItem[];
  onSearch: (query: string) => void;
  onNavigateUrl: (url: string) => void;
  onLaunchGameta: (prompt: string) => void;
  onOpenDuckAi: () => void;
  onOpenAzasel: () => void;
  onOpenWelft: () => void;
  onOpenMemory: () => void;
  onTriggerFileUpload: () => void;
}

const QUICK_SITES = [
  {
    title: 'Wikipedia',
    subtitle: 'Enciclopedia libre',
    url: 'https://es.wikipedia.org/wiki/Privacidad_en_Internet',
    icon: BookOpen,
  },
  {
    title: 'MDN Web Docs',
    subtitle: 'Documentación web',
    url: 'https://developer.mozilla.org/es/docs/Web/Privacy',
    icon: Code2,
  },
  {
    title: 'DuckDuckGo Privacy',
    subtitle: 'Guía de protección',
    url: 'https://duckduckgo.com/duckduckgo-help-pages/privacy/web-tracking-protections/',
    icon: ShieldCheck,
  },
  {
    title: 'YouTube Sin Anuncios',
    subtitle: 'Modo DuckPlayer',
    url: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
    icon: PlaySquare,
  },
  {
    title: 'MSN correo digital',
    subtitle: 'Correo del ecosistema',
    url: 'https://msn-digital.ai.studio',
    icon: Mail,
  },
  {
    title: 'Sistemobile DC · Nube',
    subtitle: 'Nube de datos',
    url: 'https://sistemobile-dc.ai.studio',
    icon: Cloud,
  },
  {
    title: 'Sistemobile',
    subtitle: 'Ecosistema principal',
    url: 'https://sistemobile.ai.studio',
    icon: Smartphone,
  },
];

const AGENT_PRESETS = [
  'Busca qué es la protección contra rastreo web de DuckDuckGo, abre una página oficial sin anuncios y resúmela en 5 puntos.',
  'Compara los mejores navegadores enfocados en privacidad en 2026 y genera una tabla comparativa clara.',
  'Investiga cómo funciona el Microsoft Copilot SDK y Muse (SOUL.md) y extrae una guía técnica rápida.',
];

export default function BrowserHomeView({
  stats,
  bookmarks,
  onSearch,
  onNavigateUrl,
  onLaunchGameta,
  onOpenDuckAi,
  onOpenAzasel,
  onOpenWelft,
  onOpenMemory,
  onTriggerFileUpload,
}: BrowserHomeViewProps) {
  const [mode, setMode] = useState<'search' | 'gameta'>('search');
  const [input, setInput] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = input.trim();
    if (!trimmed) return;
    if (mode === 'gameta') {
      onLaunchGameta(trimmed);
      return;
    }
    if (/^https?:\/\//i.test(trimmed) || (/^[a-zA-Z0-9-]+\.[a-zA-Z]{2,}/.test(trimmed) && !trimmed.includes(' '))) {
      onNavigateUrl(trimmed);
    } else {
      onSearch(trimmed);
    }
  };

  return (
    <div className="min-h-full flex flex-col justify-between px-6 py-10 md:py-14 max-w-5xl mx-auto">
      <div className="space-y-8">
        {/* Official Cover + Brand Emblem + Headline */}
        <div className="max-w-2xl mx-auto rounded-2xl border border-amber-400/25 bg-[#0D1219]/85 backdrop-blur-md p-4 sm:p-5 shadow-xl">
          <div className="flex flex-col sm:flex-row items-center gap-5">
            <div className="relative w-32 h-36 sm:w-36 sm:h-40 rounded-xl overflow-hidden border border-amber-400/40 bg-black shadow-lg shrink-0">
              <img
                src="/gameta-logo.jpg"
                alt="Portada oficial de GAMETA Browser"
                className="h-full w-full object-contain object-center"
              />
            </div>

            <div className="flex-1 flex flex-col items-center sm:items-start text-center sm:text-left space-y-2.5">
              <div className="flex items-center gap-3">
                <img
                  src="/gameta-logo.jpg"
                  alt="Logo de GAMETA Browser"
                  className="h-11 w-11 rounded-xl object-cover border border-amber-400/50 bg-black shadow-sm shrink-0"
                />
                <div className="text-left">
                  <h1 className="text-2xl md:text-3xl font-bold tracking-tight text-white drop-shadow-sm">
                    GAMETA Browser
                  </h1>
                  <p className="text-xs md:text-sm text-amber-300/90">
                    DuckDuckGo Search · Protection. Privacy. Peace of mind.
                  </p>
                </div>
              </div>

              <p className="max-w-xl text-sm md:text-base text-slate-200 text-balance">
                Navegación privada sin anuncios invasivos, reproductor sin rastreo y modo automático con el superagente inteligente GAMETA.
              </p>
            </div>
          </div>
        </div>

        {/* Mode Switch + Central Search / Superagent Bar */}
        <div className="max-w-2xl mx-auto space-y-3">
          <div className="flex items-center justify-center">
            <div className="inline-flex items-center gap-1 p-1 rounded-lg bg-[#10151D]/85 backdrop-blur-md border border-white/15">
              <button
                type="button"
                onClick={() => setMode('search')}
                className={`flex items-center gap-2 px-3.5 py-1.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                  mode === 'search'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                <Search className="h-3.5 w-3.5 text-[#DE5833]" />
                <span>Búsqueda privada DuckDuckGo</span>
              </button>
              <button
                type="button"
                onClick={() => setMode('gameta')}
                className={`flex items-center gap-2 px-3.5 py-1.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                  mode === 'gameta'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                <Bot className="h-3.5 w-3.5 text-[#DE5833]" />
                <span>Modo Automático GAMETA</span>
              </button>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="relative">
            <div className="flex items-center rounded-xl border border-white/20 bg-[#0D1219]/90 backdrop-blur-md shadow-lg focus-within:border-[#DE5833] focus-within:ring-2 focus-within:ring-[#DE5833]/30 transition-all">
              <span className="pl-4 text-slate-400">
                {mode === 'gameta' ? <Bot className="h-5 w-5 text-[#DE5833]" /> : <Search className="h-5 w-5" />}
              </span>
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder={
                  mode === 'gameta'
                    ? 'Asigna una misión autónoma a GAMETA (ej. investiga, compara y abre pestañas)...'
                    : 'Busca en DuckDuckGo sin rastreo o escribe una URL (https://...)'
                }
                className="w-full px-3.5 py-3.5 text-sm md:text-base bg-transparent text-white placeholder:text-slate-400 focus:outline-none"
                aria-label="Barra principal de búsqueda o instrucción GAMETA"
              />
              <button
                type="submit"
                className="mr-2 px-4 py-2 rounded-lg bg-[#DE5833] hover:bg-[#c84b28] text-white text-xs md:text-sm font-semibold transition-colors whitespace-nowrap shrink-0 flex items-center gap-1.5"
              >
                <span>{mode === 'gameta' ? 'Ejecutar' : 'Buscar'}</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </form>

          {mode === 'gameta' && (
            <div className="pt-1 space-y-1.5">
              <p className="text-xs text-slate-300">Misiones rápidas sugeridas:</p>
              <div className="grid grid-cols-1 gap-1.5">
                {AGENT_PRESETS.map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => onLaunchGameta(preset)}
                    className="text-left px-3 py-2 rounded-lg border border-white/15 bg-[#10151D]/80 backdrop-blur-md hover:border-[#DE5833]/70 text-xs text-slate-200 transition-colors flex items-center justify-between gap-2"
                  >
                    <span className="truncate">{preset}</span>
                    <ArrowRight className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Real Session Protection Ledger */}
        <div className="max-w-3xl mx-auto grid grid-cols-1 sm:grid-cols-3 border border-white/15 rounded-xl divide-y sm:divide-y-0 sm:divide-x divide-white/15 bg-[#10151D]/80 backdrop-blur-md">
          <div className="p-4">
            <div className="text-xs text-slate-300">Anuncios y scripts bloqueados</div>
            <div className="mt-1 text-2xl font-bold font-mono tabular-nums text-white">
              {stats.totalAdsBlocked + stats.totalTrackersBlocked}
            </div>
            <div className="mt-0.5 text-xs text-emerald-400">
              Protección activa en {stats.pagesCleaned} páginas
            </div>
          </div>
          <div className="p-4">
            <div className="text-xs text-slate-300">Parámetros UTM / ID eliminados</div>
            <div className="mt-1 text-2xl font-bold font-mono tabular-nums text-white">
              {stats.totalParamsStripped}
            </div>
            <div className="mt-0.5 text-xs text-slate-400">
              Enlaces saneados antes de abrir
            </div>
          </div>
          <div className="p-4 flex flex-col justify-between">
            <div>
              <div className="text-xs text-slate-300">Superagente de Voz</div>
              <div className="mt-1 text-sm font-semibold text-white">
                Azasel IA · Avatar en Vivo
              </div>
            </div>
            <div className="mt-2 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={onOpenAzasel}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-300 hover:underline w-fit"
              >
                <Mic className="h-3.5 w-3.5" />
                <span>Abrir Azasel IA</span>
              </button>
              <button
                type="button"
                onClick={onOpenDuckAi}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-300 hover:text-white w-fit"
              >
                <Sparkles className="h-3.5 w-3.5" />
                <span>Duck.ai</span>
              </button>
            </div>
          </div>
        </div>

        {/* Integrated Ecosystem Bar: WELFT Studio + Memory + File Integration */}
        <div className="max-w-3xl mx-auto grid grid-cols-1 sm:grid-cols-3 gap-3">
          <button
            type="button"
            onClick={onOpenWelft}
            className="flex items-center gap-3 p-3.5 rounded-xl border border-white/15 bg-[#10151D]/80 backdrop-blur-md hover:border-cyan-400/60 text-left transition-colors"
          >
            <div className="h-9 w-9 rounded-lg bg-cyan-500/15 text-cyan-300 flex items-center justify-center shrink-0">
              <Layers className="h-4 w-4" />
            </div>
            <div className="min-w-0">
              <div className="text-xs font-semibold text-white truncate">SkanerAI WELFT Studio</div>
              <div className="text-[11px] text-slate-300 truncate">Navegador compañero integrado</div>
            </div>
          </button>

          <button
            type="button"
            onClick={onOpenMemory}
            className="flex items-center gap-3 p-3.5 rounded-xl border border-white/15 bg-[#10151D]/80 backdrop-blur-md hover:border-amber-400/60 text-left transition-colors"
          >
            <div className="h-9 w-9 rounded-lg bg-amber-500/15 text-amber-300 flex items-center justify-center shrink-0">
              <Brain className="h-4 w-4" />
            </div>
            <div className="min-w-0">
              <div className="text-xs font-semibold text-white truncate">Memoria del Navegador</div>
              <div className="text-[11px] text-slate-300 truncate">MEMORY.md + notas activas</div>
            </div>
          </button>

          <button
            type="button"
            onClick={onTriggerFileUpload}
            className="flex items-center gap-3 p-3.5 rounded-xl border border-white/15 bg-[#10151D]/80 backdrop-blur-md hover:border-[#DE5833] text-left transition-colors"
          >
            <div className="h-9 w-9 rounded-lg bg-[#DE5833]/20 text-[#DE5833] flex items-center justify-center shrink-0">
              <FileUp className="h-4 w-4" />
            </div>
            <div className="min-w-0">
              <div className="text-xs font-semibold text-white truncate">Integrar archivo</div>
              <div className="text-[11px] text-slate-300 truncate">HTML, PDF, voz/audio o texto</div>
            </div>
          </button>
        </div>

        {/* Quick Privacy Sites & User Bookmarks */}
        <div className="max-w-3xl mx-auto space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-slate-100">
              Accesos directos sin rastreo
            </h2>
            <span className="text-xs text-slate-300">
              DuckPlayer + Lector anti-anuncios
            </span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {QUICK_SITES.map((site) => {
              const Icon = site.icon;
              return (
                <button
                  key={site.url}
                  type="button"
                  onClick={() => onNavigateUrl(site.url)}
                  className="flex items-start gap-3 p-3.5 rounded-xl border border-white/15 bg-[#10151D]/80 backdrop-blur-md hover:border-amber-400/50 text-left transition-colors"
                >
                  <div className="h-8 w-8 rounded-lg bg-white/10 flex items-center justify-center shrink-0 text-amber-300">
                    <Icon className="h-4 w-4" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-sm font-semibold text-white truncate">
                      {site.title}
                    </div>
                    <div className="text-xs text-slate-300 truncate">
                      {site.subtitle}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>

          {bookmarks.length > 0 && (
            <div className="pt-2">
              <p className="text-xs font-medium text-slate-300 mb-2">Tus marcadores guardados</p>
              <div className="flex flex-wrap gap-2">
                {bookmarks.map((bm) => (
                  <button
                    key={bm.id}
                    type="button"
                    onClick={() => onNavigateUrl(bm.url)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-white/15 bg-[#10151D]/80 backdrop-blur-md hover:border-[#DE5833] text-xs font-medium text-slate-100 transition-colors"
                  >
                    <Globe className="h-3.5 w-3.5 text-slate-300" />
                    <span className="truncate max-w-[180px]">{bm.title}</span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      <footer className="mt-10 pt-4 border-t border-white/15 flex flex-wrap items-center justify-between gap-4 text-xs text-slate-300">
        <span>GAMETA Browser · Privacidad por defecto con motor DuckDuckGo</span>
        <span>Cero telemetría · Cero anuncios patrocinados</span>
      </footer>
    </div>
  );
}
