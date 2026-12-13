import { useState } from 'react';
import {
  Search,
  ShieldCheck,
  ExternalLink,
  Bot,
  FileUp,
  Brain,
  Eye,
  LayoutGrid,
  Globe,
  Lock,
} from 'lucide-react';
import { WELFT_STUDIO_HTML_URL } from '../data/initialMemory';

interface WelftStudioViewProps {
  onSearch: (query: string) => void;
  onNavigateUrl: (url: string) => void;
  onOpenAzasel: () => void;
  onOpenMemory: () => void;
  onTriggerFileUpload: () => void;
}

const ENGINES = [
  { id: 'web', label: 'Todo' },
  { id: 'news', label: 'Noticias' },
  { id: 'images', label: 'Imágenes' },
  { id: 'maps', label: 'Mapas' },
  { id: 'files', label: 'Archivos' },
];

export default function WelftStudioView({
  onSearch,
  onNavigateUrl,
  onOpenAzasel,
  onOpenMemory,
  onTriggerFileUpload,
}: WelftStudioViewProps) {
  const [query, setQuery] = useState('');
  const [engine, setEngine] = useState('web');
  const [showRawHtml, setShowRawHtml] = useState(false);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const q = query.trim();
    if (!q) return;
    if (/^https?:\/\//i.test(q)) {
      onNavigateUrl(q);
      return;
    }
    const suffix =
      engine === 'news'
        ? ' noticias'
        : engine === 'images'
        ? ' imagenes'
        : engine === 'maps'
        ? ' mapa ubicacion'
        : engine === 'files'
        ? ' filetype:pdf'
        : '';
    onSearch(`${q}${suffix}`);
  };

  return (
    <div className="min-h-full bg-[#020713] text-[#F3FBFF] px-5 py-6">
      <div className="max-w-6xl mx-auto space-y-6">
        {/* Top Bar */}
        <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-cyan-500/25">
          <div>
            <div className="text-[11px] tracking-widest text-cyan-300/80 uppercase">
              MATRIX GROUP · SXC-NET · WELFT Browser Studio
            </div>
            <h1 className="text-2xl font-bold text-white flex items-center gap-2">
              <span>SkanerAI Incógnito</span>
              <ShieldCheck className="h-5 w-5 text-cyan-400" />
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setShowRawHtml((v) => !v)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-cyan-500/40 bg-[#071B2D] hover:bg-[#0B2B43] text-xs font-medium text-cyan-100 transition-colors"
            >
              {showRawHtml ? <LayoutGrid className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
              <span>{showRawHtml ? 'Vista Integrada' : 'Ver Maqueta HTML Original'}</span>
            </button>

            <button
              type="button"
              onClick={onTriggerFileUpload}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-cyan-500/40 bg-[#071B2D] hover:bg-[#0B2B43] text-xs font-medium text-cyan-100 transition-colors"
            >
              <FileUp className="h-3.5 w-3.5" />
              <span>Integrar archivo</span>
            </button>

            <button
              type="button"
              onClick={onOpenMemory}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-cyan-500/40 bg-[#071B2D] hover:bg-[#0B2B43] text-xs font-medium text-cyan-100 transition-colors"
            >
              <Brain className="h-3.5 w-3.5" />
              <span>Memoria</span>
            </button>

            <button
              type="button"
              onClick={onOpenAzasel}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#DE5833] hover:bg-[#c84b28] text-white text-xs font-semibold transition-colors"
            >
              <Bot className="h-3.5 w-3.5" />
              <span>Azasel IA en Vivo</span>
            </button>
          </div>
        </div>

        {showRawHtml ? (
          <div className="rounded-xl border border-cyan-500/35 overflow-hidden bg-black h-[72vh]">
            <iframe
              src={WELFT_STUDIO_HTML_URL}
              title="SkanerAI WELFT Browser Studio HTML"
              sandbox="allow-scripts allow-popups"
              className="w-full h-full border-0"
            />
          </div>
        ) : (
          <>
            {/* Search & Engine Tabs */}
            <section className="max-w-3xl mx-auto space-y-3 py-4 text-center">
              <p className="text-sm text-cyan-100/80">
                Buscador privado conectado al motor anti-anuncios de GAMETA y DuckDuckGo
              </p>

              <form onSubmit={handleSearch} className="flex items-center gap-2 p-1.5 rounded-2xl border border-cyan-400/60 bg-[#04111F]">
                <Search className="h-5 w-5 ml-3 text-cyan-300 shrink-0" />
                <input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Buscar en la web sin rastreadores o abrir URL..."
                  className="flex-1 bg-transparent px-2 py-2.5 text-sm text-white placeholder:text-slate-400 focus:outline-none"
                />
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-cyan-400 hover:bg-cyan-300 text-[#021221] text-xs font-bold transition-colors whitespace-nowrap shrink-0"
                >
                  Buscar
                </button>
              </form>

              <div className="flex items-center justify-center gap-2 flex-wrap">
                {ENGINES.map((eng) => (
                  <button
                    key={eng.id}
                    type="button"
                    onClick={() => setEngine(eng.id)}
                    className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold border transition-colors ${
                      engine === eng.id
                        ? 'bg-[#0D4054] border-cyan-400 text-white'
                        : 'bg-[#081A2B] border-cyan-500/30 text-cyan-200 hover:border-cyan-400/60'
                    }`}
                  >
                    {eng.label}
                  </button>
                ))}
              </div>
            </section>

            {/* Ecosystem Cards */}
            <section className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <article className="p-5 rounded-xl border border-cyan-500/35 bg-[#071627]/90 space-y-3">
                <div className="flex items-center justify-between">
                  <h2 className="text-base font-semibold text-white flex items-center gap-2">
                    <Globe className="h-4 w-4 text-cyan-400" />
                    <span>Google Integration Hub & Sistemobile</span>
                  </h2>
                </div>
                <p className="text-xs text-slate-300 leading-relaxed">
                  Acceso directo a tus nodos conectados dentro del ecosistema SXcaner: Sistemobile, MSNdigital, SXcore AI SDK y sistemobile DC.
                </p>
                <div className="flex flex-wrap gap-3 pt-1">
                  <button
                    type="button"
                    onClick={() => onNavigateUrl('https://sistemobile.ai.studio/')}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-cyan-300 hover:underline"
                  >
                    <span>Abrir Sistemobile</span>
                    <ExternalLink className="h-3 w-3" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onNavigateUrl('https://msn-digital.ai.studio/')}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-cyan-300 hover:underline"
                  >
                    <span>Abrir MSNdigital</span>
                    <ExternalLink className="h-3 w-3" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onNavigateUrl('https://sistemobile-dc.ai.studio/')}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-cyan-300 hover:underline"
                  >
                    <span>Abrir sistemobile DC</span>
                    <ExternalLink className="h-3 w-3" />
                  </button>
                </div>
              </article>

              <article className="p-5 rounded-xl border border-cyan-500/35 bg-[#071627]/90 space-y-3">
                <h2 className="text-base font-semibold text-white flex items-center gap-2">
                  <Lock className="h-4 w-4 text-emerald-400" />
                  <span>Cifrado, Privacidad y Anti-Huella</span>
                </h2>
                <p className="text-xs text-slate-300 leading-relaxed">
                  A diferencia de la maqueta HTML estática, aquí WELFT Studio está respaldado por el proxy anti-anuncios de GAMETA, DuckDuckGo y la memoria local privada.
                </p>
                <div className="flex flex-wrap gap-3 pt-1">
                  <button
                    type="button"
                    onClick={onOpenAzasel}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-[#DE5833] hover:underline"
                  >
                    <Bot className="h-3.5 w-3.5" />
                    <span>Hablar con Azasel IA</span>
                  </button>
                  <button
                    type="button"
                    onClick={onOpenMemory}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-300 hover:underline"
                  >
                    <Brain className="h-3.5 w-3.5" />
                    <span>Ver Memoria Integrada</span>
                  </button>
                </div>
              </article>
            </section>
          </>
        )}
      </div>
    </div>
  );
}
