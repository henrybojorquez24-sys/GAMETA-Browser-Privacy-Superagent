import { useState } from 'react';
import {
  Shield,
  Sun,
  Moon,
  Flame,
  Mail,
  Copy,
  Check,
  Trash2,
  Bot,
  PlaySquare,
  Globe,
} from 'lucide-react';
import type { BookmarkItem, HistoryEntry, PrivacySettings, PrivacyStats } from '../types/browser';

interface SettingsViewProps {
  settings: PrivacySettings;
  stats: PrivacyStats;
  bookmarks: BookmarkItem[];
  history: HistoryEntry[];
  onUpdateSettings: (patch: Partial<PrivacySettings>) => void;
  onBurnAllData: () => void;
  onRemoveBookmark: (id: string) => void;
  onNavigateUrl: (url: string) => void;
}

const ADJECTIVES = ['bruma', 'escudo', 'norte', 'faro', 'cobalto', 'cedro', 'pulso', 'delta'];
const NOUNS = ['halcon', 'orion', 'lince', 'prisma', 'sendero', 'valle', 'eco', 'nodo'];

function generateDuckAlias(): string {
  const adj = ADJECTIVES[Math.floor(Math.random() * ADJECTIVES.length)];
  const noun = NOUNS[Math.floor(Math.random() * NOUNS.length)];
  const num = Math.floor(100 + Math.random() * 900);
  return `${adj}-${noun}-${num}@duck.com`;
}

export default function SettingsView({
  settings,
  stats,
  bookmarks,
  history,
  onUpdateSettings,
  onBurnAllData,
  onRemoveBookmark,
  onNavigateUrl,
}: SettingsViewProps) {
  const [duckAlias, setDuckAlias] = useState(() => generateDuckAlias());
  const [copied, setCopied] = useState(false);

  const handleCopyAlias = async () => {
    try {
      await navigator.clipboard.writeText(duckAlias);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard fallback ignored
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-6 py-8 space-y-8">
      <header className="flex flex-wrap items-center justify-between gap-4 pb-5 border-b border-slate-200 dark:border-slate-800">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
            Ajustes de Privacidad y GAMETA
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Control total sobre bloqueo de anuncios, tema visual, alias privados y permisos del superagente.
          </p>
        </div>

        <button
          type="button"
          onClick={onBurnAllData}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-red-600 hover:bg-red-700 text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0"
        >
          <Flame className="h-4 w-4" />
          <span>Quemar historial y datos</span>
        </button>
      </header>

      {/* Theme & Visual Mode */}
      <section className="p-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#161D26] space-y-4">
        <h2 className="text-base font-semibold text-slate-900 dark:text-white">Apariencia del navegador</h2>
        <div className="flex items-center justify-between gap-4">
          <div>
            <p className="text-sm font-medium text-slate-800 dark:text-slate-200">Tema de interfaz</p>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Cambia entre modo claro de alto contraste o modo oscuro nocturno.
            </p>
          </div>
          <div className="flex items-center gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-800">
            <button
              type="button"
              onClick={() => onUpdateSettings({ theme: 'light' })}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                settings.theme === 'light'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              <Sun className="h-3.5 w-3.5" />
              <span>Claro</span>
            </button>
            <button
              type="button"
              onClick={() => onUpdateSettings({ theme: 'dark' })}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                settings.theme === 'dark'
                  ? 'bg-slate-700 text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              <Moon className="h-3.5 w-3.5" />
              <span>Oscuro</span>
            </button>
          </div>
        </div>
      </section>

      {/* Ad Blocker & Tracking Protection */}
      <section className="p-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#161D26] space-y-4">
        <div className="flex items-center gap-2">
          <Shield className="h-4 w-4 text-[#DE5833]" />
          <h2 className="text-base font-semibold text-slate-900 dark:text-white">
            Motor de Bloqueo de Anuncios y DuckPlayer
          </h2>
        </div>

        <div className="divide-y divide-slate-100 dark:divide-slate-800">
          <div className="py-3 flex items-center justify-between gap-4">
            <div>
              <p className="text-sm font-medium text-slate-800 dark:text-slate-200">Agresividad del bloqueador</p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Estricto elimina todos los scripts de terceros; Estándar bloquea redes publicitarias y rastreadores conocidos.
              </p>
            </div>
            <div className="flex items-center gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-800">
              <button
                type="button"
                onClick={() => onUpdateSettings({ blockerLevel: 'standard' })}
                className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors ${
                  settings.blockerLevel === 'standard'
                    ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                Estándar
              </button>
              <button
                type="button"
                onClick={() => onUpdateSettings({ blockerLevel: 'strict' })}
                className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors ${
                  settings.blockerLevel === 'strict'
                    ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                Estricto
              </button>
            </div>
          </div>

          <label className="py-3 flex items-center justify-between gap-4 cursor-pointer">
            <div>
              <p className="text-sm font-medium text-slate-800 dark:text-slate-200">
                Anti-Fingerprinting y protección de huella digital
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Bloquea scripts que intentan identificar tu dispositivo mediante canvas, audio o fuentes.
              </p>
            </div>
            <input
              type="checkbox"
              checked={settings.antiFingerprinting}
              onChange={(e) => onUpdateSettings({ antiFingerprinting: e.target.checked })}
              className="h-4 w-4 accent-[#DE5833]"
            />
          </label>

          <label className="py-3 flex items-center justify-between gap-4 cursor-pointer">
            <div>
              <p className="text-sm font-medium text-slate-800 dark:text-slate-200">
                Limpieza automática de enlaces (UTM / fbclid / gclid)
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Elimina parámetros de seguimiento de todas las URLs antes de navegar.
              </p>
            </div>
            <input
              type="checkbox"
              checked={settings.stripUrlTrackers}
              onChange={(e) => onUpdateSettings({ stripUrlTrackers: e.target.checked })}
              className="h-4 w-4 accent-[#DE5833]"
            />
          </label>

          <label className="py-3 flex items-center justify-between gap-4 cursor-pointer">
            <div className="flex items-start gap-2">
              <PlaySquare className="h-4 w-4 mt-0.5 text-[#DE5833] shrink-0" />
              <div>
                <p className="text-sm font-medium text-slate-800 dark:text-slate-200">
                  DuckPlayer (YouTube sin anuncios ni cookies)
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Reproduce enlaces de YouTube mediante incrustación privada sin anuncios pre-roll.
                </p>
              </div>
            </div>
            <input
              type="checkbox"
              checked={settings.duckPlayerEnabled}
              onChange={(e) => onUpdateSettings({ duckPlayerEnabled: e.target.checked })}
              className="h-4 w-4 accent-[#DE5833]"
            />
          </label>

          <label className="py-3 flex items-center justify-between gap-4 cursor-pointer">
            <div className="flex items-start gap-2">
              <Bot className="h-4 w-4 mt-0.5 text-[#DE5833] shrink-0" />
              <div>
                <p className="text-sm font-medium text-slate-800 dark:text-slate-200">
                  Permitir que GAMETA abra pestañas automáticamente
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Cuando ejecutes misiones en modo automático, GAMETA podrá abrir las mejores fuentes verificadas en nuevas pestañas.
                </p>
              </div>
            </div>
            <input
              type="checkbox"
              checked={settings.autoOpenAgentTabs}
              onChange={(e) => onUpdateSettings({ autoOpenAgentTabs: e.target.checked })}
              className="h-4 w-4 accent-[#DE5833]"
            />
          </label>
        </div>
      </section>

      {/* Email Protection Local Alias Generator */}
      <section className="p-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#161D26] space-y-3">
        <div className="flex items-center gap-2">
          <Mail className="h-4 w-4 text-[#DE5833]" />
          <h2 className="text-base font-semibold text-slate-900 dark:text-white">
            Email Protection · Generador de alias privados
          </h2>
        </div>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Genera una dirección privada desechable para evitar rastreadores ocultos en boletines y registros.
        </p>
        <div className="flex flex-wrap items-center gap-2">
          <code className="px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-sm font-mono text-slate-900 dark:text-slate-100">
            {duckAlias}
          </code>
          <button
            type="button"
            onClick={handleCopyAlias}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-200 transition-colors"
          >
            {copied ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
            <span>{copied ? 'Copiado' : 'Copiar'}</span>
          </button>
          <button
            type="button"
            onClick={() => setDuckAlias(generateDuckAlias())}
            className="px-3 py-2 rounded-lg bg-[#DE5833] hover:bg-[#c84b28] text-white text-xs font-semibold transition-colors"
          >
            Generar otro alias
          </button>
        </div>
      </section>

      {/* Bookmarks & Recent History */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <section className="p-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#161D26] space-y-3">
          <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
            Marcadores guardados ({bookmarks.length})
          </h2>
          {bookmarks.length === 0 ? (
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Aún no has guardado marcadores. Usa el icono de marcador en la barra de direcciones.
            </p>
          ) : (
            <ul className="divide-y divide-slate-100 dark:divide-slate-800">
              {bookmarks.map((bm) => (
                <li key={bm.id} className="py-2 flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => onNavigateUrl(bm.url)}
                    className="text-left min-w-0 flex-1 text-xs font-medium text-blue-700 dark:text-blue-400 hover:underline truncate"
                  >
                    {bm.title}
                  </button>
                  <button
                    type="button"
                    onClick={() => onRemoveBookmark(bm.id)}
                    className="p-1 text-slate-400 hover:text-red-500 transition-colors"
                    aria-label={`Eliminar marcador ${bm.title}`}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="p-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#161D26] space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
              Historial local ({history.length})
            </h2>
            <span className="text-xs font-mono tabular-nums text-slate-500">
              {stats.totalAdsBlocked + stats.totalTrackersBlocked} bloqueados
            </span>
          </div>
          {history.length === 0 ? (
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Historial vacío. Todo se almacena localmente y puedes quemarlo en un clic.
            </p>
          ) : (
            <ul className="divide-y divide-slate-100 dark:divide-slate-800 max-h-64 overflow-y-auto">
              {history.slice(0, 15).map((entry) => (
                <li key={entry.id} className="py-2 flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => onNavigateUrl(entry.url)}
                    className="text-left min-w-0 flex-1 flex items-center gap-1.5 text-xs text-slate-700 dark:text-slate-300 hover:text-[#DE5833] truncate"
                  >
                    <Globe className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                    <span className="truncate">{entry.title}</span>
                  </button>
                  <span className="text-[11px] font-mono tabular-nums text-emerald-700 dark:text-emerald-400 shrink-0">
                    -{entry.blockedCount}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
