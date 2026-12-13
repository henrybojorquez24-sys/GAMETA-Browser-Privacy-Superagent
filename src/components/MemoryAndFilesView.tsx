import { useState } from 'react';
import {
  FileUp,
  Brain,
  Plus,
  Trash2,
  FileText,
  FileAudio,
  FileCode2,
  Film,
  Bot,
  ExternalLink,
  Volume2,
} from 'lucide-react';
import type { IntegratedFile, MemoryFact } from '../types/browser';

interface MemoryAndFilesViewProps {
  facts: MemoryFact[];
  files: IntegratedFile[];
  isIntegrating: boolean;
  onTriggerUpload: () => void;
  onAddFact: (fact: Omit<MemoryFact, 'id' | 'updatedAt'>) => void;
  onRemoveFact: (id: string) => void;
  onRemoveFile: (id: string) => void;
  onOpenWelftStudio: () => void;
  onOpenAzasel: () => void;
  onInjectAudioToAzasel: (file: IntegratedFile) => void;
}

export default function MemoryAndFilesView({
  facts,
  files,
  isIntegrating,
  onTriggerUpload,
  onAddFact,
  onRemoveFact,
  onRemoveFile,
  onOpenWelftStudio,
  onOpenAzasel,
  onInjectAudioToAzasel,
}: MemoryAndFilesViewProps) {
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('Proyecto');
  const [content, setContent] = useState('');

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !content.trim()) return;
    onAddFact({
      title: title.trim(),
      category: category.trim() || 'Nota',
      content: content.trim(),
      source: 'Manual',
    });
    setTitle('');
    setContent('');
  };

  return (
    <div className="max-w-5xl mx-auto px-6 py-8 space-y-8">
      <header className="flex flex-wrap items-center justify-between gap-4 pb-5 border-b border-slate-200 dark:border-slate-800">
        <div>
          <div className="flex items-center gap-2">
            <Brain className="h-5 w-5 text-[#DE5833]" />
            <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
              Memoria Integrada y Archivos del Navegador
            </h1>
          </div>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Azasel IA y GAMETA leen esta memoria automáticamente para conocer tus proyectos, archivos y preferencias.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onTriggerUpload}
            disabled={isIntegrating}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#DE5833] hover:bg-[#c84b28] disabled:opacity-60 text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0"
          >
            <FileUp className="h-4 w-4" />
            <span>{isIntegrating ? 'Integrando archivo...' : 'Integrar archivo'}</span>
          </button>
          <button
            type="button"
            onClick={onOpenAzasel}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-xs font-semibold text-slate-800 dark:text-slate-100 transition-colors whitespace-nowrap shrink-0"
          >
            <Bot className="h-4 w-4 text-[#DE5833]" />
            <span>Ir a Azasel IA</span>
          </button>
        </div>
      </header>

      {/* Integrated Files Section */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-semibold text-slate-900 dark:text-white">
            Archivos integrados ({files.length})
          </h2>
          <span className="text-xs text-slate-500 dark:text-slate-400">
            Soporta HTML, PDF, TXT/MD/JSON, Audio (MP3/WAV) y Video (MP4)
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {files.map((file) => {
            const Icon =
              file.kind === 'html'
                ? FileCode2
                : file.kind === 'audio'
                ? FileAudio
                : file.kind === 'video'
                ? Film
                : FileText;
            return (
              <div
                key={file.id}
                className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#161D26] flex items-start justify-between gap-3"
              >
                <div className="flex items-start gap-3 min-w-0">
                  <div className="h-9 w-9 rounded-lg bg-[#DE5833]/10 text-[#DE5833] flex items-center justify-center shrink-0">
                    <Icon className="h-4 w-4" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                      {file.name}
                    </div>
                    <div className="text-xs text-slate-500 dark:text-slate-400">
                      {file.mimeType} · {(file.size / 1024).toFixed(1)} KB
                    </div>
                    {file.textContent && (
                      <p className="mt-1 text-xs text-slate-600 dark:text-slate-300 line-clamp-2">
                        {file.textContent}
                      </p>
                    )}

                    <div className="mt-2 flex flex-wrap items-center gap-2">
                      {file.id === 'file-welft-html' && (
                        <button
                          type="button"
                          onClick={onOpenWelftStudio}
                          className="inline-flex items-center gap-1 text-xs font-semibold text-blue-700 dark:text-blue-400 hover:underline"
                        >
                          <ExternalLink className="h-3 w-3" />
                          <span>Abrir WELFT Studio</span>
                        </button>
                      )}
                      {file.kind === 'audio' && file.mediaUrl && (
                        <button
                          type="button"
                          onClick={() => onInjectAudioToAzasel(file)}
                          className="inline-flex items-center gap-1 text-xs font-semibold text-[#DE5833] hover:underline"
                        >
                          <Volume2 className="h-3 w-3" />
                          <span>Inyectar voz en Azasel IA</span>
                        </button>
                      )}
                      {file.mediaUrl && file.kind === 'document' && (
                        <a
                          href={file.mediaUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-xs font-semibold text-blue-700 dark:text-blue-400 hover:underline"
                        >
                          <ExternalLink className="h-3 w-3" />
                          <span>Ver documento</span>
                        </a>
                      )}
                    </div>
                  </div>
                </div>

                {!file.id.startsWith('file-') && (
                  <button
                    type="button"
                    onClick={() => onRemoveFile(file.id)}
                    className="p-1.5 text-slate-400 hover:text-red-500 transition-colors shrink-0"
                    aria-label={`Eliminar ${file.name}`}
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* Memory Facts + Add Form */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <section className="lg:col-span-7 space-y-3">
          <h2 className="text-base font-semibold text-slate-900 dark:text-white">
            Base de memoria activa ({facts.length} bloques)
          </h2>
          <div className="space-y-3">
            {facts.map((fact) => (
              <article
                key={fact.id}
                className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#161D26] space-y-1.5"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="text-xs text-slate-500 dark:text-slate-400">
                      {fact.category} · Fuente: {fact.source}
                    </div>
                    <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                      {fact.title}
                    </h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => onRemoveFact(fact.id)}
                    className="p-1 text-slate-400 hover:text-red-500 transition-colors shrink-0"
                    aria-label={`Eliminar nota ${fact.title}`}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
                <p className="text-xs md:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                  {fact.content}
                </p>
              </article>
            ))}
          </div>
        </section>

        <section className="lg:col-span-5">
          <form
            onSubmit={handleAdd}
            className="p-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#161D26] space-y-3 sticky top-6"
          >
            <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
              Agregar recuerdo o regla al navegador
            </h2>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                Título
              </label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Ej. Dominio principal sxcaner.company"
                className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-xs text-slate-900 dark:text-white focus:outline-none focus:border-[#DE5833]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                Categoría
              </label>
              <input
                type="text"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                placeholder="Proyecto / Regla / Preferencia"
                className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-xs text-slate-900 dark:text-white focus:outline-none focus:border-[#DE5833]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                Contenido (sin contraseñas ni PINs)
              </label>
              <textarea
                rows={4}
                value={content}
                onChange={(e) => setContent(e.target.value)}
                placeholder="Describe lo que Azasel IA y GAMETA deben recordar..."
                className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-xs text-slate-900 dark:text-white focus:outline-none focus:border-[#DE5833]"
              />
            </div>
            <button
              type="submit"
              disabled={!title.trim() || !content.trim()}
              className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-[#DE5833] hover:bg-[#c84b28] disabled:opacity-50 text-white text-xs font-semibold transition-colors"
            >
              <Plus className="h-4 w-4" />
              <span>Guardar en memoria</span>
            </button>
          </form>
        </section>
      </div>
    </div>
  );
}
