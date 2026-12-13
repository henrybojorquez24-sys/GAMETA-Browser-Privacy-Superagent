import { useState } from 'react';
import {
  Bot,
  Send,
  ShieldCheck,
  Search,
  Globe,
  Table2,
  ExternalLink,
  Loader2,
  CheckCircle2,
  AlertCircle,
  Maximize2,
  X,
} from 'lucide-react';
import type { AgentStepEvent, AgentTableData, GametaMission } from '../types/browser';

interface GametaAgentPanelProps {
  missions: GametaMission[];
  isRunning: boolean;
  isFullTab?: boolean;
  autoOpenTabs: boolean;
  activePageContext?: { title: string; url: string; content: string } | null;
  onRunMission: (prompt: string) => void;
  onToggleAutoOpenTabs: (val: boolean) => void;
  onOpenUrlInTab: (url: string, title?: string) => void;
  onExpandToTab?: () => void;
  onCloseDrawer?: () => void;
}

const QUICK_MISSIONS = [
  'Busca los navegadores más privados en 2026, compara sus funciones anti-rastreo y crea una tabla.',
  'Investiga qué es el Microsoft Copilot SDK y Muse (SOUL.md) y resúmelo con fuentes limpias.',
  'Busca cómo funciona DuckDuckGo Email Protection y DuckPlayer para YouTube sin anuncios.',
];

function MissionTable({ table }: { table: AgentTableData }) {
  if (!table.columns.length) return null;
  return (
    <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#161D26] overflow-hidden">
      <div className="px-3.5 py-2.5 border-b border-slate-200 dark:border-slate-800 flex items-center gap-2 bg-slate-50 dark:bg-slate-900/50">
        <Table2 className="h-3.5 w-3.5 text-[#DE5833]" />
        <span className="text-xs font-semibold text-slate-900 dark:text-white">{table.title}</span>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse text-xs">
          <thead>
            <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/30">
              {table.columns.map((col, idx) => (
                <th key={idx} className="px-3 py-2 font-semibold text-slate-700 dark:text-slate-200">
                  {col}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
            {table.rows.map((row, rIdx) => (
              <tr key={rIdx} className="hover:bg-slate-50 dark:hover:bg-slate-800/30">
                {row.map((cell, cIdx) => (
                  <td key={cIdx} className="px-3 py-2 text-slate-700 dark:text-slate-300 align-top">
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

function StepIcon({ type }: { type: AgentStepEvent['type'] }) {
  if (type === 'tool_call') return <Search className="h-3.5 w-3.5 text-[#DE5833] shrink-0" />;
  if (type === 'ad_blocked') return <ShieldCheck className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />;
  if (type === 'open_tab') return <ExternalLink className="h-3.5 w-3.5 text-blue-600 dark:text-blue-400 shrink-0" />;
  if (type === 'answer') return <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />;
  if (type === 'error') return <AlertCircle className="h-3.5 w-3.5 text-red-500 shrink-0" />;
  return <Globe className="h-3.5 w-3.5 text-slate-400 shrink-0" />;
}

export default function GametaAgentPanel({
  missions,
  isRunning,
  isFullTab = false,
  autoOpenTabs,
  activePageContext,
  onRunMission,
  onToggleAutoOpenTabs,
  onOpenUrlInTab,
  onExpandToTab,
  onCloseDrawer,
}: GametaAgentPanelProps) {
  const [prompt, setPrompt] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = prompt.trim();
    if (!trimmed || isRunning) return;
    setPrompt('');
    onRunMission(trimmed);
  };

  return (
    <div
      className={`flex flex-col h-full ${
        isFullTab
          ? 'max-w-5xl mx-auto w-full px-6 py-6'
          : 'bg-slate-50 dark:bg-[#11161E] border-l border-slate-200 dark:border-slate-800'
      }`}
    >
      {/* Header */}
      <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2 bg-white dark:bg-[#161D26] rounded-t-xl">
        <div className="flex items-center gap-2 min-w-0">
          <div className="h-7 w-7 rounded-lg bg-[#DE5833]/10 text-[#DE5833] flex items-center justify-center shrink-0">
            <Bot className="h-4 w-4" />
          </div>
          <div className="min-w-0">
            <h2 className="text-sm font-bold text-slate-900 dark:text-white truncate">
              GAMETA · Modo Automático
            </h2>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
              Superagente autónomo con búsqueda DuckDuckGo y bloqueo de anuncios
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          {!isFullTab && onExpandToTab && (
            <button
              type="button"
              onClick={onExpandToTab}
              title="Abrir GAMETA en pestaña completa"
              className="h-8 w-8 flex items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
              aria-label="Expandir GAMETA a pestaña"
            >
              <Maximize2 className="h-3.5 w-3.5" />
            </button>
          )}
          {!isFullTab && onCloseDrawer && (
            <button
              type="button"
              onClick={onCloseDrawer}
              title="Cerrar panel lateral GAMETA"
              className="h-8 w-8 flex items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
              aria-label="Cerrar panel GAMETA"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>

      {/* Controls Bar */}
      <div className="px-4 py-2 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2 bg-white/70 dark:bg-[#161D26]/60 text-xs">
        <label className="inline-flex items-center gap-2 cursor-pointer text-slate-700 dark:text-slate-300">
          <input
            type="checkbox"
            checked={autoOpenTabs}
            onChange={(e) => onToggleAutoOpenTabs(e.target.checked)}
            className="h-3.5 w-3.5 accent-[#DE5833]"
          />
          <span>Auto-abrir pestañas verificadas</span>
        </label>
        {activePageContext && (
          <button
            type="button"
            disabled={isRunning}
            onClick={() =>
              onRunMission(
                `Analiza la página que tengo abierta (${activePageContext.url}), extrae los puntos principales y compáralos si hace falta.`
              )
            }
            className="text-xs font-semibold text-[#DE5833] hover:underline disabled:opacity-50"
          >
            Analizar pestaña actual
          </button>
        )}
      </div>

      {/* Missions Timeline */}
      <div className="flex-1 overflow-y-auto p-4 space-y-5">
        {missions.length === 0 ? (
          <div className="space-y-4 py-4">
            <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#161D26] space-y-2">
              <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                Superagente GAMETA listo para actuar
              </h3>
              <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                Asigna una tarea compleja. GAMETA buscará automáticamente en DuckDuckGo, navegará por páginas reales eliminando anuncios y rastreadores, estructurará tablas comparativas y abrirá pestañas útiles por ti.
              </p>
            </div>

            <div className="space-y-2">
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Prueba una misión automática:
              </p>
              {QUICK_MISSIONS.map((q) => (
                <button
                  key={q}
                  type="button"
                  onClick={() => onRunMission(q)}
                  className="w-full text-left p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#161D26] hover:border-[#DE5833] text-xs text-slate-700 dark:text-slate-200 transition-colors"
                >
                  {q}
                </button>
              ))}
            </div>
          </div>
        ) : (
          missions.map((mission) => (
            <section
              key={mission.id}
              className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#161D26] p-4 space-y-3"
            >
              <div className="flex items-start justify-between gap-3 pb-2 border-b border-slate-100 dark:border-slate-800">
                <p className="text-xs font-semibold text-slate-900 dark:text-white leading-snug">
                  {mission.prompt}
                </p>
                <span className="text-[11px] font-mono tabular-nums text-emerald-700 dark:text-emerald-400 whitespace-nowrap shrink-0">
                  {mission.status === 'running' ? 'Ejecutando...' : `-${mission.totalBlockedDuringMission} rastreadores`}
                </span>
              </div>

              {/* Live Agent Tool Steps */}
              <ul className="space-y-2">
                {mission.steps.map((step) => (
                  <li key={step.id} className="flex items-start gap-2 text-xs">
                    <div className="mt-0.5">
                      <StepIcon type={step.type} />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="font-medium text-slate-800 dark:text-slate-200">
                        {step.url ? (
                          <button
                            type="button"
                            onClick={() => onOpenUrlInTab(step.url!, step.title)}
                            className="text-left text-blue-700 dark:text-blue-400 hover:underline"
                          >
                            {step.title}
                          </button>
                        ) : (
                          step.title
                        )}
                      </div>
                      {step.detail && step.type !== 'answer' && (
                        <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 break-words">
                          {step.detail}
                        </p>
                      )}
                    </div>
                  </li>
                ))}
              </ul>

              {mission.status === 'running' && (
                <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 pt-1">
                  <Loader2 className="h-3.5 w-3.5 animate-spin text-[#DE5833]" />
                  <span>GAMETA ejecutando pasos autónomos...</span>
                </div>
              )}

              {/* Generated Structured Tables */}
              {mission.tables.map((tbl, idx) => (
                <MissionTable key={idx} table={tbl} />
              ))}

              {/* Final Answer */}
              {mission.finalAnswer && (
                <div className="pt-2 border-t border-slate-100 dark:border-slate-800 text-xs md:text-sm text-slate-800 dark:text-slate-200 leading-relaxed whitespace-pre-wrap">
                  {mission.finalAnswer}
                </div>
              )}

              {/* Verified Sources */}
              {mission.sources.length > 0 && (
                <div className="pt-2 border-t border-slate-100 dark:border-slate-800 space-y-1.5">
                  <p className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                    Fuentes verificadas sin anuncios:
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {mission.sources.map((src) => (
                      <button
                        key={src.url}
                        type="button"
                        onClick={() => onOpenUrlInTab(src.url, src.title)}
                        className="inline-flex items-center gap-1 text-[11px] font-medium text-blue-700 dark:text-blue-400 hover:underline"
                      >
                        <ExternalLink className="h-3 w-3 shrink-0" />
                        <span className="truncate max-w-[220px]">{src.title}</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </section>
          ))
        )}
      </div>

      {/* Mission Composer */}
      <form
        onSubmit={handleSubmit}
        className="p-3 border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-[#161D26]"
      >
        <div className="flex items-center gap-2">
          <input
            type="text"
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            placeholder="Ordena una misión autónoma a GAMETA..."
            className="flex-1 px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-xs md:text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-[#DE5833]"
          />
          <button
            type="submit"
            disabled={isRunning || !prompt.trim()}
            className="px-3.5 py-2 rounded-lg bg-[#DE5833] hover:bg-[#c84b28] disabled:opacity-50 text-white text-xs font-semibold transition-colors inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
          >
            {isRunning ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Send className="h-3.5 w-3.5" />}
            <span>Ejecutar</span>
          </button>
        </div>
      </form>
    </div>
  );
}
