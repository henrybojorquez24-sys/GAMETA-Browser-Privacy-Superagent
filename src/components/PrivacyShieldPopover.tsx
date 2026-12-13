import { Shield, ShieldCheck, ShieldAlert, Lock, EyeOff, Link2Off, X } from 'lucide-react';
import type { BlockedItem, PrivacySettings, PrivacyStats } from '../types/browser';

interface PrivacyShieldPopoverProps {
  isOpen: boolean;
  onClose: () => void;
  domain: string;
  httpsUpgraded: boolean;
  blockedItems: BlockedItem[];
  stats: PrivacyStats;
  settings: PrivacySettings;
  onUpdateSettings: (patch: Partial<PrivacySettings>) => void;
}

const CATEGORY_LABELS: Record<BlockedItem['category'], string> = {
  'ad-network': 'Red publicitaria',
  tracker: 'Rastreador',
  fingerprinting: 'Huella digital',
  'cookie-banner': 'Banner de cookies',
  'url-param': 'Parámetro UTM/ID',
  'iframe-ad': 'Iframe publicitario',
};

export default function PrivacyShieldPopover({
  isOpen,
  onClose,
  domain,
  httpsUpgraded,
  blockedItems,
  stats,
  settings,
  onUpdateSettings,
}: PrivacyShieldPopoverProps) {
  if (!isOpen) return null;

  return (
    <div
      className="absolute left-0 top-12 z-50 w-[380px] max-w-[calc(100vw-2rem)] rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#161D26] shadow-xl text-slate-900 dark:text-slate-100"
      role="dialog"
      aria-label="Panel de protección de privacidad"
    >
      <div className="flex items-center justify-between px-4 py-3 border-b border-slate-200 dark:border-slate-800">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-emerald-600/10 text-emerald-700 dark:text-emerald-400">
            <ShieldCheck className="h-4 w-4" />
          </div>
          <div className="min-w-0">
            <p className="text-sm font-semibold truncate">{domain || 'Navegación local privada'}</p>
            <p className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
              <Lock className="h-3 w-3 shrink-0" />
              <span>{httpsUpgraded ? 'Conexión cifrada HTTPS mejorada' : 'Protección DuckDuckGo activa'}</span>
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="h-8 w-8 flex items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          aria-label="Cerrar panel de privacidad"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className="grid grid-cols-3 divide-x divide-slate-200 dark:divide-slate-800 border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/40">
        <div className="px-3 py-2.5 text-center">
          <div className="text-base font-bold font-mono tabular-nums text-slate-900 dark:text-white">
            {blockedItems.length}
          </div>
          <div className="text-[11px] text-slate-500 dark:text-slate-400">En esta página</div>
        </div>
        <div className="px-3 py-2.5 text-center">
          <div className="text-base font-bold font-mono tabular-nums text-slate-900 dark:text-white">
            {stats.totalAdsBlocked + stats.totalTrackersBlocked}
          </div>
          <div className="text-[11px] text-slate-500 dark:text-slate-400">Total sesión</div>
        </div>
        <div className="px-3 py-2.5 text-center">
          <div className="text-base font-bold font-mono tabular-nums text-slate-900 dark:text-white">
            {stats.totalParamsStripped}
          </div>
          <div className="text-[11px] text-slate-500 dark:text-slate-400">Enlaces limpios</div>
        </div>
      </div>

      <div className="p-4 space-y-3 border-b border-slate-200 dark:border-slate-800">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs font-medium text-slate-700 dark:text-slate-200">
            <Shield className="h-4 w-4 text-[#DE5833]" />
            <span>Nivel de bloqueo de anuncios</span>
          </div>
          <div className="flex items-center gap-1 p-0.5 bg-slate-100 dark:bg-slate-800 rounded-lg">
            <button
              type="button"
              onClick={() => onUpdateSettings({ blockerLevel: 'standard' })}
              className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                settings.blockerLevel === 'standard'
                  ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              Estándar
            </button>
            <button
              type="button"
              onClick={() => onUpdateSettings({ blockerLevel: 'strict' })}
              className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                settings.blockerLevel === 'strict'
                  ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              Estricto
            </button>
          </div>
        </div>

        <label className="flex items-center justify-between gap-3 cursor-pointer text-xs text-slate-700 dark:text-slate-300">
          <span className="flex items-center gap-2">
            <EyeOff className="h-4 w-4 text-slate-500" />
            <span>Protección contra huella digital (Fingerprint)</span>
          </span>
          <input
            type="checkbox"
            checked={settings.antiFingerprinting}
            onChange={(e) => onUpdateSettings({ antiFingerprinting: e.target.checked })}
            className="h-4 w-4 accent-[#DE5833] rounded"
          />
        </label>

        <label className="flex items-center justify-between gap-3 cursor-pointer text-xs text-slate-700 dark:text-slate-300">
          <span className="flex items-center gap-2">
            <Link2Off className="h-4 w-4 text-slate-500" />
            <span>Limpiar rastreadores UTM / fbclid en enlaces</span>
          </span>
          <input
            type="checkbox"
            checked={settings.stripUrlTrackers}
            onChange={(e) => onUpdateSettings({ stripUrlTrackers: e.target.checked })}
            className="h-4 w-4 accent-[#DE5833] rounded"
          />
        </label>
      </div>

      <div className="max-h-56 overflow-y-auto p-3">
        <p className="px-1 pb-2 text-xs font-medium text-slate-500 dark:text-slate-400">
          Elementos neutralizados en la vista actual
        </p>
        {blockedItems.length === 0 ? (
          <div className="px-2 py-4 text-center text-xs text-slate-500 dark:text-slate-400">
            No se detectaron scripts ni rastreadores activos en esta vista.
          </div>
        ) : (
          <ul className="divide-y divide-slate-100 dark:divide-slate-800/80">
            {blockedItems.slice(0, 20).map((item) => (
              <li key={item.id} className="py-2 px-1 flex items-start gap-2.5 text-xs">
                <ShieldAlert className="h-3.5 w-3.5 mt-0.5 shrink-0 text-[#DE5833]" />
                <div className="min-w-0 flex-1">
                  <div className="font-mono text-[11px] text-slate-800 dark:text-slate-200 truncate">
                    {item.target}
                  </div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400">
                    {CATEGORY_LABELS[item.category]} · {item.reason}
                  </div>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
