import { useState } from 'react';
import {
  ShieldCheck,
  Bot,
  MessageSquare,
  PlaySquare,
  ExternalLink,
  Link as LinkIcon,
  Lock,
  RefreshCw,
} from 'lucide-react';
import type { BrowsedPage } from '../types/browser';

interface CleanReaderViewProps {
  page?: BrowsedPage;
  isLoading?: boolean;
  error?: string;
  duckPlayerEnabled: boolean;
  onNavigateUrl: (url: string) => void;
  onReload: () => void;
  onInspectShield: () => void;
  onAskGametaAboutPage: (page: BrowsedPage) => void;
  onAskDuckAiAboutPage: (page: BrowsedPage) => void;
}

export default function CleanReaderView({
  page,
  isLoading,
  error,
  duckPlayerEnabled,
  onNavigateUrl,
  onReload,
  onInspectShield,
  onAskGametaAboutPage,
  onAskDuckAiAboutPage,
}: CleanReaderViewProps) {
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});

  if (isLoading) {
    return (
      <div className="max-w-4xl mx-auto px-6 py-10 space-y-5">
        <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
          <RefreshCw className="h-3.5 w-3.5 animate-spin text-[#DE5833]" />
          <span>Limpiando anuncios, scripts de terceros y píxeles de rastreo...</span>
        </div>
        <div className="h-8 w-2/3 rounded bg-slate-200 dark:bg-slate-800 animate-pulse" />
        <div className="h-4 w-full rounded bg-slate-100 dark:bg-slate-800/70 animate-pulse" />
        <div className="h-4 w-11/12 rounded bg-slate-100 dark:bg-slate-800/70 animate-pulse" />
        <div className="h-4 w-4/5 rounded bg-slate-100 dark:bg-slate-800/70 animate-pulse" />
      </div>
    );
  }

  if (error || !page) {
    return (
      <div className="max-w-2xl mx-auto px-6 py-12 text-center space-y-4">
        <p className="text-sm font-medium text-red-600 dark:text-red-400">
          {error || 'No se pudo cargar esta página en el modo lector seguro.'}
        </p>
        <button
          type="button"
          onClick={onReload}
          className="px-4 py-2 rounded-lg bg-[#DE5833] text-white text-xs font-semibold hover:bg-[#c84b28] transition-colors"
        >
          Reintentar carga limpia
        </button>
      </div>
    );
  }

  const totalBlocked = page.blockedItems.length + page.strippedUrlParams;

  return (
    <div className="max-w-6xl mx-auto px-6 py-6 space-y-6">
      {/* Clean Page Protection Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-200 dark:border-slate-800">
        <div className="flex flex-wrap items-center gap-2.5 text-xs text-slate-600 dark:text-slate-300">
          <button
            type="button"
            onClick={onInspectShield}
            className="inline-flex items-center gap-1.5 font-semibold text-emerald-700 dark:text-emerald-400 hover:underline"
          >
            <ShieldCheck className="h-4 w-4 shrink-0" />
            <span className="font-mono tabular-nums">{totalBlocked} elementos bloqueados</span>
          </button>
          <span aria-hidden="true">·</span>
          <span className="inline-flex items-center gap-1 font-mono text-slate-500 dark:text-slate-400">
            <Lock className="h-3 w-3" />
            <span>{page.domain}</span>
          </span>
          <span aria-hidden="true">·</span>
          <span className="font-mono tabular-nums text-slate-500 dark:text-slate-400">
            {page.loadTimeMs} ms
          </span>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => onAskDuckAiAboutPage(page)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-xs font-medium text-slate-800 dark:text-slate-100 transition-colors whitespace-nowrap shrink-0"
          >
            <MessageSquare className="h-3.5 w-3.5 text-[#DE5833]" />
            <span>Preguntar a Duck.ai</span>
          </button>
          <button
            type="button"
            onClick={() => onAskGametaAboutPage(page)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#DE5833] hover:bg-[#c84b28] text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0"
          >
            <Bot className="h-3.5 w-3.5" />
            <span>Analizar con GAMETA</span>
          </button>
        </div>
      </div>

      {/* DuckPlayer Ad-Free YouTube Embed */}
      {page.youtubeVideoId && duckPlayerEnabled && (
        <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#161D26] overflow-hidden">
          <div className="px-4 py-2.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3 bg-slate-50 dark:bg-slate-900/50">
            <div className="flex items-center gap-2 text-xs font-semibold text-slate-800 dark:text-slate-100">
              <PlaySquare className="h-4 w-4 text-[#DE5833]" />
              <span>DuckPlayer · YouTube sin anuncios ni cookies de seguimiento</span>
            </div>
            <span className="text-xs font-mono text-slate-500 dark:text-slate-400">
              youtube-nocookie.com
            </span>
          </div>
          <div className="aspect-video w-full bg-black">
            <iframe
              className="w-full h-full"
              src={`https://www.youtube-nocookie.com/embed/${page.youtubeVideoId}?rel=0&modestbranding=1`}
              title={page.title}
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
              referrerPolicy="strict-origin-when-cross-origin"
            />
          </div>
        </section>
      )}

      {/* Main Clean Article + Extracted Links */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <article className="lg:col-span-8 space-y-5 bg-white dark:bg-[#161D26] p-6 md:p-8 rounded-xl border border-slate-200 dark:border-slate-800">
          <header className="space-y-2 pb-4 border-b border-slate-200 dark:border-slate-800">
            <h1 className="text-2xl md:text-3xl font-bold tracking-tight text-slate-900 dark:text-white text-balance">
              {page.title}
            </h1>
            {page.description && (
              <p className="text-sm md:text-base text-slate-600 dark:text-slate-300 leading-relaxed">
                {page.description}
              </p>
            )}
          </header>

          {page.blocks.length === 0 ? (
            <div className="py-6 space-y-3 text-sm text-slate-600 dark:text-slate-300">
              <p>
                Esta página utiliza renderizado dinámico del lado del cliente. Puedes navegar por sus enlaces limpios en el panel derecho o pedirle a GAMETA que la analice.
              </p>
            </div>
          ) : (
            <div className="space-y-4 text-slate-800 dark:text-slate-200 leading-relaxed">
              {page.blocks.map((block, idx) => {
                if (block.type === 'heading') {
                  if (block.level === 1) {
                    return (
                      <h2 key={idx} className="text-xl font-bold text-slate-900 dark:text-white pt-3">
                        {block.text}
                      </h2>
                    );
                  }
                  if (block.level === 2) {
                    return (
                      <h3 key={idx} className="text-lg font-semibold text-slate-900 dark:text-white pt-2">
                        {block.text}
                      </h3>
                    );
                  }
                  return (
                    <h4 key={idx} className="text-base font-semibold text-slate-800 dark:text-slate-100 pt-1">
                      {block.text}
                    </h4>
                  );
                }
                if (block.type === 'paragraph') {
                  return (
                    <p key={idx} className="text-[15px] leading-7 text-slate-700 dark:text-slate-300 max-w-[70ch]">
                      {block.text}
                    </p>
                  );
                }
                if (block.type === 'quote') {
                  return (
                    <blockquote
                      key={idx}
                      className="p-4 rounded-lg bg-slate-50 dark:bg-slate-900/50 border border-slate-200 dark:border-slate-800 text-sm italic text-slate-700 dark:text-slate-300"
                    >
                      {block.text}
                    </blockquote>
                  );
                }
                if (block.type === 'code') {
                  return (
                    <pre
                      key={idx}
                      className="p-4 rounded-lg bg-slate-900 text-slate-100 text-xs overflow-x-auto font-mono"
                    >
                      <code>{block.text}</code>
                    </pre>
                  );
                }
                if (block.type === 'list') {
                  return (
                    <ul key={idx} className="list-disc pl-6 space-y-1.5 text-[15px] text-slate-700 dark:text-slate-300">
                      {block.items.map((item, i) => (
                        <li key={i}>{item}</li>
                      ))}
                    </ul>
                  );
                }
                if (block.type === 'image') {
                  if (failedImages[block.src]) return null;
                  return (
                    <figure key={idx} className="my-3">
                      <img
                        src={block.src}
                        alt={block.alt}
                        referrerPolicy="no-referrer"
                        onError={() => setFailedImages((prev) => ({ ...prev, [block.src]: true }))}
                        className="max-h-96 w-auto rounded-lg border border-slate-200 dark:border-slate-800 object-contain"
                      />
                    </figure>
                  );
                }
                return null;
              })}
            </div>
          )}
        </article>

        {/* Extracted Clean Links & Direct External Escape */}
        <aside className="lg:col-span-4 space-y-4">
          <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#161D26] space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-xs font-semibold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                <LinkIcon className="h-3.5 w-3.5 text-[#DE5833]" />
                <span>Enlaces limpios de la página</span>
              </h2>
              <span className="text-xs font-mono tabular-nums text-slate-500">{page.links.length}</span>
            </div>
            {page.links.length === 0 ? (
              <p className="text-xs text-slate-500 dark:text-slate-400">
                No se encontraron enlaces externos adicionales.
              </p>
            ) : (
              <ul className="divide-y divide-slate-100 dark:divide-slate-800/70 max-h-[420px] overflow-y-auto">
                {page.links.map((link) => (
                  <li key={link.href} className="py-2">
                    <button
                      type="button"
                      onClick={() => onNavigateUrl(link.href)}
                      className="text-left text-xs font-medium text-blue-700 dark:text-blue-400 hover:underline line-clamp-2"
                    >
                      {link.text}
                    </button>
                    <div className="text-[11px] font-mono text-slate-400 truncate mt-0.5">{link.href}</div>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/40 space-y-2.5">
            <p className="text-xs text-slate-600 dark:text-slate-400">
              URL original verificada sin parámetros de rastreo:
            </p>
            <div className="text-[11px] font-mono break-all text-slate-700 dark:text-slate-300">
              {page.finalUrl}
            </div>
            <a
              href={page.finalUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-800 dark:text-slate-200 hover:text-[#DE5833] transition-colors"
            >
              <span>Abrir sitio original en pestaña externa</span>
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
          </div>
        </aside>
      </div>
    </div>
  );
}
