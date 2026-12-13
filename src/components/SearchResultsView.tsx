import { Bot, ExternalLink, ShieldCheck, Globe, Search } from 'lucide-react';
import type { SearchResponse } from '../types/browser';

interface SearchResultsViewProps {
  query: string;
  data?: SearchResponse;
  isLoading?: boolean;
  error?: string;
  onOpenUrl: (url: string) => void;
  onAskGameta: (prompt: string) => void;
  onRetrySearch: (query: string) => void;
}

export default function SearchResultsView({
  query,
  data,
  isLoading,
  error,
  onOpenUrl,
  onAskGameta,
  onRetrySearch,
}: SearchResultsViewProps) {
  if (isLoading) {
    return (
      <div className="max-w-4xl mx-auto px-6 py-8 space-y-5">
        <div className="h-5 w-64 rounded bg-slate-200 dark:bg-slate-800 animate-pulse" />
        {[1, 2, 3, 4].map((n) => (
          <div key={n} className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 space-y-2.5">
            <div className="h-4 w-48 rounded bg-slate-200 dark:bg-slate-800 animate-pulse" />
            <div className="h-5 w-3/4 rounded bg-slate-200 dark:bg-slate-800 animate-pulse" />
            <div className="h-4 w-full rounded bg-slate-100 dark:bg-slate-800/60 animate-pulse" />
          </div>
        ))}
      </div>
    );
  }

  if (error) {
    return (
      <div className="max-w-2xl mx-auto px-6 py-12 text-center space-y-4">
        <p className="text-sm text-red-600 dark:text-red-400 font-medium">{error}</p>
        <button
          type="button"
          onClick={() => onRetrySearch(query)}
          className="px-4 py-2 rounded-lg bg-[#DE5833] text-white text-xs font-semibold hover:bg-[#c84b28] transition-colors"
        >
          Reintentar búsqueda privada
        </button>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto px-6 py-6 space-y-6">
      {/* Privacy Search Status Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-slate-200 dark:border-slate-800">
        <div className="flex items-center gap-2.5 text-xs text-slate-600 dark:text-slate-300">
          <ShieldCheck className="h-4 w-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
          <span>Búsqueda DuckDuckGo sin rastreo</span>
          <span aria-hidden="true">·</span>
          <span className="font-mono tabular-nums">
            {data?.results.length ?? 0} resultados orgánicos
          </span>
          <span aria-hidden="true">·</span>
          <span className="font-mono tabular-nums text-emerald-700 dark:text-emerald-400">
            {data?.blockedInSearch ?? 0} rastreadores/anuncios filtrados
          </span>
        </div>

        <button
          type="button"
          onClick={() =>
            onAskGameta(
              `Investiga a fondo "${query}" usando DuckDuckGo, abre las mejores fuentes sin anuncios y dame un resumen estructurado.`
            )
          }
          className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-lg bg-[#DE5833] hover:bg-[#c84b28] text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0"
        >
          <Bot className="h-3.5 w-3.5" />
          <span>Resumir con GAMETA</span>
        </button>
      </div>

      {/* Instant Answer Panel */}
      {data?.instantAnswer && (
        <section className="p-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#161D26] space-y-2.5">
          <div className="flex items-start justify-between gap-4">
            <div className="space-y-1.5">
              <div className="text-xs text-slate-500 dark:text-slate-400">
                Respuesta instantánea · {data.instantAnswer.source}
              </div>
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                {data.instantAnswer.heading}
              </h2>
            </div>
            {data.instantAnswer.image && (
              <img
                src={data.instantAnswer.image}
                alt={data.instantAnswer.heading}
                referrerPolicy="no-referrer"
                className="h-14 w-14 rounded-lg object-contain bg-slate-100 dark:bg-slate-800 p-1 shrink-0"
              />
            )}
          </div>
          <p className="text-sm leading-relaxed text-slate-700 dark:text-slate-300">
            {data.instantAnswer.abstract}
          </p>
          <button
            type="button"
            onClick={() => onOpenUrl(data.instantAnswer!.sourceUrl)}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline"
          >
            <span>Abrir fuente sin anuncios</span>
            <ExternalLink className="h-3 w-3" />
          </button>
        </section>
      )}

      {/* Organic Search Results */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 space-y-4">
          {!data?.results || data.results.length === 0 ? (
            <div className="p-8 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#161D26] text-center space-y-3">
              <Search className="h-6 w-6 mx-auto text-slate-400" />
              <p className="text-sm text-slate-600 dark:text-slate-300">
                No se obtuvieron resultados web directos para "{query}". Puedes pedirle a GAMETA que investigue o probar con términos más amplios.
              </p>
              <button
                type="button"
                onClick={() => onAskGameta(`Investiga sobre: ${query}`)}
                className="px-4 py-2 rounded-lg bg-[#DE5833] text-white text-xs font-semibold hover:bg-[#c84b28] transition-colors"
              >
                Investigar con GAMETA Superagente
              </button>
            </div>
          ) : (
            data.results.map((item) => (
              <article
                key={item.url}
                className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#161D26] hover:border-slate-300 dark:hover:border-slate-700 transition-colors space-y-1.5"
              >
                <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 min-w-0">
                  <Globe className="h-3.5 w-3.5 shrink-0" />
                  <span className="font-mono truncate">{item.displayUrl}</span>
                  {item.strippedParams > 0 && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="text-emerald-700 dark:text-emerald-400 shrink-0">
                        {item.strippedParams} rastreador(es) eliminado(s)
                      </span>
                    </>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => onOpenUrl(item.url)}
                  className="text-left block text-base font-semibold text-blue-700 dark:text-blue-400 hover:underline leading-snug"
                >
                  {item.title}
                </button>
                {item.snippet && (
                  <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                    {item.snippet}
                  </p>
                )}
              </article>
            ))
          )}
        </div>

        {/* Related Topics Sidebar */}
        <aside className="lg:col-span-4 space-y-4">
          {data?.relatedTopics && data.relatedTopics.length > 0 && (
            <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#161D26] space-y-3">
              <h3 className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                Temas relacionados en DuckDuckGo
              </h3>
              <ul className="space-y-2">
                {data.relatedTopics.map((topic) => (
                  <li key={topic.url}>
                    <button
                      type="button"
                      onClick={() => onOpenUrl(topic.url)}
                      className="text-left text-xs text-slate-600 dark:text-slate-300 hover:text-[#DE5833] transition-colors line-clamp-2"
                    >
                      {topic.text}
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/40 space-y-2">
            <h3 className="text-xs font-semibold text-slate-800 dark:text-slate-200">
              Navegación limpia garantizada
            </h3>
            <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
              Al hacer clic en cualquier resultado, GAMETA abre la página a través de su proxy anti-rastreo: elimina scripts publicitarios, píxeles ocultos y banners de cookies antes de renderizar.
            </p>
          </div>
        </aside>
      </div>
    </div>
  );
}
