import { useState, useEffect, useRef, useCallback } from 'react';
import {
  Plus,
  X,
  ArrowLeft,
  ArrowRight,
  RotateCw,
  Home,
  ShieldCheck,
  Star,
  Bot,
  MessageSquare,
  Flame,
  Sun,
  Moon,
  Settings,
  Lock,
  Search,
  FileUp,
  Mic,
  Brain,
  Layers,
} from 'lucide-react';
import type {
  AgentStepEvent,
  BookmarkItem,
  BrowserTab,
  BrowsedPage,
  ChatMessage,
  DuckAiPersona,
  GametaMission,
  HistoryEntry,
  IntegratedFile,
  MemoryFact,
  PrivacySettings,
  PrivacyStats,
  SearchResponse,
  TabKind,
} from './types/browser';
import { INITIAL_INTEGRATED_FILES, INITIAL_MEMORY_FACTS } from './data/initialMemory';
import PrivacyShieldPopover from './components/PrivacyShieldPopover';
import BrowserHomeView from './components/BrowserHomeView';
import SearchResultsView from './components/SearchResultsView';
import CleanReaderView from './components/CleanReaderView';
import DuckAiView from './components/DuckAiView';
import GametaAgentPanel from './components/GametaAgentPanel';
import AzaselAgentView from './components/AzaselAgentView';
import WelftStudioView from './components/WelftStudioView';
import MemoryAndFilesView from './components/MemoryAndFilesView';
import SettingsView from './components/SettingsView';

const STORAGE_KEYS = {
  settings: 'gameta_privacy_settings_v1',
  stats: 'gameta_privacy_stats_v1',
  bookmarks: 'gameta_bookmarks_v1',
  history: 'gameta_history_v1',
  memory: 'gameta_browser_memory_v1',
};

const DEFAULT_SETTINGS: PrivacySettings = {
  blockerLevel: 'strict',
  antiFingerprinting: true,
  stripUrlTrackers: true,
  duckPlayerEnabled: true,
  autoOpenAgentTabs: true,
  theme: 'light',
};

const DEFAULT_STATS: PrivacyStats = {
  totalAdsBlocked: 0,
  totalTrackersBlocked: 0,
  totalParamsStripped: 0,
  pagesCleaned: 0,
};

function createTab(kind: TabKind = 'home', url = 'gameta://home', title = 'Nueva pestaña'): BrowserTab {
  return {
    id: `tab-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    kind,
    url,
    title,
    historyStack: [{ kind, url, title }],
    historyIndex: 0,
  };
}

function loadJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return { ...fallback, ...JSON.parse(raw) } as T;
  } catch {
    return fallback;
  }
}

function loadArray<T>(key: string, fallback: T[]): T[] {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as T[]) : fallback;
  } catch {
    return fallback;
  }
}

export default function App() {
  const [settings, setSettings] = useState<PrivacySettings>(() => loadJson(STORAGE_KEYS.settings, DEFAULT_SETTINGS));
  const [stats, setStats] = useState<PrivacyStats>(() => loadJson(STORAGE_KEYS.stats, DEFAULT_STATS));
  const [bookmarks, setBookmarks] = useState<BookmarkItem[]>(() => loadArray(STORAGE_KEYS.bookmarks, []));
  const [history, setHistory] = useState<HistoryEntry[]>(() => loadArray(STORAGE_KEYS.history, []));

  const [tabs, setTabs] = useState<BrowserTab[]>(() => [createTab('home', 'gameta://home', 'Inicio · GAMETA')]);
  const [activeTabId, setActiveTabId] = useState<string>(() => '');

  const [omniboxText, setOmniboxText] = useState('');
  const [shieldOpen, setShieldOpen] = useState(false);
  const [gametaDrawerOpen, setGametaDrawerOpen] = useState(false);
  const [burnNotice, setBurnNotice] = useState<string | null>(null);

  // Duck.ai State (in-memory only for strict privacy)
  const [duckMessages, setDuckMessages] = useState<ChatMessage[]>([]);
  const [duckPersona, setDuckPersona] = useState<DuckAiPersona>('duck-ai');

  // GAMETA & Azasel Superagent State
  const [missions, setMissions] = useState<GametaMission[]>([]);
  const [azaselMissions, setAzaselMissions] = useState<GametaMission[]>([]);
  const [isMissionRunning, setIsMissionRunning] = useState(false);

  // Integrated Browser Memory & Uploaded Files
  const [memoryFacts, setMemoryFacts] = useState<MemoryFact[]>(() => {
    const saved = loadArray<MemoryFact>(STORAGE_KEYS.memory, []);
    return saved.length > 0 ? saved : INITIAL_MEMORY_FACTS;
  });
  const [integratedFiles, setIntegratedFiles] = useState<IntegratedFile[]>(INITIAL_INTEGRATED_FILES);
  const [injectedAudioFile, setInjectedAudioFile] = useState<IntegratedFile | null>(null);
  const [isIntegratingFile, setIsIntegratingFile] = useState(false);

  const omniboxRef = useRef<HTMLInputElement>(null);
  const shieldWrapperRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Ensure activeTabId always resolves cleanly
  const currentTab = tabs.find((t) => t.id === activeTabId) || tabs[0];

  useEffect(() => {
    if (!activeTabId && tabs[0]) {
      setActiveTabId(tabs[0].id);
    }
  }, [activeTabId, tabs]);

  // Sync theme class on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (settings.theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    localStorage.setItem(STORAGE_KEYS.settings, JSON.stringify(settings));
  }, [settings]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.stats, JSON.stringify(stats));
  }, [stats]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.bookmarks, JSON.stringify(bookmarks));
  }, [bookmarks]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.history, JSON.stringify(history));
  }, [history]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.memory, JSON.stringify(memoryFacts));
  }, [memoryFacts]);

  const memoryContextString = memoryFacts
    .map((f) => `[${f.category}] ${f.title}: ${f.content}`)
    .join('\n');

  // Sync omnibox text with active tab
  useEffect(() => {
    if (!currentTab) return;
    if (currentTab.kind === 'home') {
      setOmniboxText('');
    } else if (currentTab.kind === 'search') {
      setOmniboxText(currentTab.query || '');
    } else {
      setOmniboxText(currentTab.url);
    }
  }, [currentTab?.id, currentTab?.url, currentTab?.kind, currentTab?.query]);

  // Close Shield popover on outside click
  useEffect(() => {
    const handleClick = (e: MouseEvent) => {
      if (shieldWrapperRef.current && !shieldWrapperRef.current.contains(e.target as Node)) {
        setShieldOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, []);

  const updateSettings = useCallback((patch: Partial<PrivacySettings>) => {
    setSettings((prev) => ({ ...prev, ...patch }));
  }, []);

  const updateTabById = useCallback((tabId: string, updater: (tab: BrowserTab) => BrowserTab) => {
    setTabs((prev) => prev.map((t) => (t.id === tabId ? updater(t) : t)));
  }, []);

  const runSearchInTab = useCallback(
    async (tabId: string, rawQuery: string, pushHistory = true) => {
      const query = rawQuery.trim();
      if (!query) return;

      const searchUrl = `gameta://search?q=${encodeURIComponent(query)}`;
      updateTabById(tabId, (tab) => {
        const nextStack = pushHistory
          ? [...tab.historyStack.slice(0, tab.historyIndex + 1), { kind: 'search' as TabKind, url: searchUrl, title: `${query} · DuckDuckGo`, query }]
          : tab.historyStack;
        return {
          ...tab,
          kind: 'search',
          url: searchUrl,
          query,
          title: `${query} · DuckDuckGo`,
          isLoading: true,
          error: undefined,
          historyStack: nextStack,
          historyIndex: pushHistory ? nextStack.length - 1 : tab.historyIndex,
        };
      });

      try {
        const res = await fetch(`/api/search?q=${encodeURIComponent(query)}`);
        const data = (await res.json()) as SearchResponse & { error?: string };
        if (!res.ok) throw new Error(data.error || 'Error al buscar en DuckDuckGo.');

        updateTabById(tabId, (tab) => ({
          ...tab,
          isLoading: false,
          searchData: data,
        }));

        if (data.blockedInSearch > 0) {
          setStats((prev) => ({
            ...prev,
            totalAdsBlocked: prev.totalAdsBlocked + data.blockedInSearch,
          }));
        }
      } catch (err) {
        updateTabById(tabId, (tab) => ({
          ...tab,
          isLoading: false,
          error: err instanceof Error ? err.message : 'Error de búsqueda privada.',
        }));
      }
    },
    [updateTabById]
  );

  const navigateUrlInTab = useCallback(
    async (tabId: string, rawUrl: string, pushHistory = true, customTitle?: string) => {
      let target = rawUrl.trim();
      if (!target) return;

      if (target === 'gameta://home') {
        updateTabById(tabId, (tab) => ({
          ...tab,
          kind: 'home',
          url: 'gameta://home',
          title: 'Inicio · GAMETA',
          isLoading: false,
          error: undefined,
        }));
        return;
      }

      if (!/^https?:\/\//i.test(target)) {
        target = `https://${target}`;
      }

      updateTabById(tabId, (tab) => {
        const tempTitle = customTitle || target.replace(/^https?:\/\//i, '').split('/')[0];
        const nextStack = pushHistory
          ? [...tab.historyStack.slice(0, tab.historyIndex + 1), { kind: 'page' as TabKind, url: target, title: tempTitle }]
          : tab.historyStack;
        return {
          ...tab,
          kind: 'page',
          url: target,
          title: tempTitle,
          isLoading: true,
          error: undefined,
          historyStack: nextStack,
          historyIndex: pushHistory ? nextStack.length - 1 : tab.historyIndex,
        };
      });

      try {
        const res = await fetch('/api/browse', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ url: target, blockerLevel: settings.blockerLevel }),
        });
        const data = (await res.json()) as BrowsedPage & { error?: string };
        if (!res.ok) throw new Error(data.error || 'No se pudo abrir la página.');

        const adsCount = data.blockedItems.filter((b) => b.category === 'ad-network' || b.category === 'iframe-ad' || b.category === 'cookie-banner').length;
        const trackersCount = data.blockedItems.length - adsCount;

        updateTabById(tabId, (tab) => ({
          ...tab,
          url: data.finalUrl,
          title: data.title || data.domain,
          isLoading: false,
          pageData: data,
        }));

        setStats((prev) => ({
          totalAdsBlocked: prev.totalAdsBlocked + adsCount,
          totalTrackersBlocked: prev.totalTrackersBlocked + trackersCount,
          totalParamsStripped: prev.totalParamsStripped + data.strippedUrlParams,
          pagesCleaned: prev.pagesCleaned + 1,
        }));

        setHistory((prev) => [
          {
            id: `hist-${Date.now()}`,
            title: data.title || data.domain,
            url: data.finalUrl,
            visitedAt: Date.now(),
            blockedCount: data.blockedItems.length + data.strippedUrlParams,
          },
          ...prev.slice(0, 49),
        ]);
      } catch (err) {
        updateTabById(tabId, (tab) => ({
          ...tab,
          isLoading: false,
          error: err instanceof Error ? err.message : 'No se pudo limpiar y abrir esta URL.',
        }));
      }
    },
    [settings.blockerLevel, updateTabById]
  );

  const openOrFocusSpecialTab = useCallback(
    (kind: TabKind, url: string, title: string) => {
      const existing = tabs.find((t) => t.kind === kind);
      if (existing) {
        setActiveTabId(existing.id);
        return;
      }
      const next = createTab(kind, url, title);
      setTabs((prev) => [...prev, next]);
      setActiveTabId(next.id);
    },
    [tabs]
  );

  const openNewTabWithUrl = useCallback(
    (url: string, title?: string) => {
      const next = createTab('page', url, title || url);
      setTabs((prev) => [...prev, next]);
      setActiveTabId(next.id);
      void navigateUrlInTab(next.id, url, true, title);
    },
    [navigateUrlInTab]
  );

  const handleNewTab = () => {
    const next = createTab('home', 'gameta://home', 'Nueva pestaña');
    setTabs((prev) => [...prev, next]);
    setActiveTabId(next.id);
    setTimeout(() => omniboxRef.current?.focus(), 50);
  };

  const handleCloseTab = (tabId: string) => {
    if (tabs.length === 1) {
      const replacement = createTab('home', 'gameta://home', 'Nueva pestaña');
      setTabs([replacement]);
      setActiveTabId(replacement.id);
      return;
    }
    const idx = tabs.findIndex((t) => t.id === tabId);
    const remaining = tabs.filter((t) => t.id !== tabId);
    setTabs(remaining);
    if (activeTabId === tabId) {
      const fallback = remaining[Math.max(0, idx - 1)] || remaining[0];
      setActiveTabId(fallback.id);
    }
  };

  const handleOmniboxSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentTab) return;
    const raw = omniboxText.trim();
    if (!raw) return;

    if (raw.startsWith('!gameta ')) {
      const missionPrompt = raw.slice(8).trim();
      if (missionPrompt) {
        setGametaDrawerOpen(true);
        void runGametaMission(missionPrompt);
      }
      return;
    }

    if (
      /^https?:\/\//i.test(raw) ||
      (/^[a-zA-Z0-9-]+(\.[a-zA-Z0-9-]+)+/.test(raw) && !raw.includes(' '))
    ) {
      void navigateUrlInTab(currentTab.id, raw);
    } else {
      void runSearchInTab(currentTab.id, raw);
    }
  };

  const handleBack = () => {
    if (!currentTab || currentTab.historyIndex <= 0) return;
    const targetIdx = currentTab.historyIndex - 1;
    const entry = currentTab.historyStack[targetIdx];
    updateTabById(currentTab.id, (t) => ({ ...t, historyIndex: targetIdx }));
    if (entry.kind === 'home') {
      updateTabById(currentTab.id, (t) => ({ ...t, kind: 'home', url: 'gameta://home', title: 'Inicio · GAMETA' }));
    } else if (entry.kind === 'search' && entry.query) {
      void runSearchInTab(currentTab.id, entry.query, false);
    } else if (entry.kind === 'page') {
      void navigateUrlInTab(currentTab.id, entry.url, false, entry.title);
    }
  };

  const handleForward = () => {
    if (!currentTab || currentTab.historyIndex >= currentTab.historyStack.length - 1) return;
    const targetIdx = currentTab.historyIndex + 1;
    const entry = currentTab.historyStack[targetIdx];
    updateTabById(currentTab.id, (t) => ({ ...t, historyIndex: targetIdx }));
    if (entry.kind === 'home') {
      updateTabById(currentTab.id, (t) => ({ ...t, kind: 'home', url: 'gameta://home', title: 'Inicio · GAMETA' }));
    } else if (entry.kind === 'search' && entry.query) {
      void runSearchInTab(currentTab.id, entry.query, false);
    } else if (entry.kind === 'page') {
      void navigateUrlInTab(currentTab.id, entry.url, false, entry.title);
    }
  };

  const handleReload = () => {
    if (!currentTab) return;
    if (currentTab.kind === 'search' && currentTab.query) {
      void runSearchInTab(currentTab.id, currentTab.query, false);
    } else if (currentTab.kind === 'page') {
      void navigateUrlInTab(currentTab.id, currentTab.url, false, currentTab.title);
    }
  };

  const handleToggleBookmark = () => {
    if (!currentTab || currentTab.kind !== 'page') return;
    const exists = bookmarks.some((b) => b.url === currentTab.url);
    if (exists) {
      setBookmarks((prev) => prev.filter((b) => b.url !== currentTab.url));
    } else {
      setBookmarks((prev) => [
        { id: `bm-${Date.now()}`, title: currentTab.title, url: currentTab.url, addedAt: Date.now() },
        ...prev,
      ]);
    }
  };

  const handleBurnAllData = () => {
    setHistory([]);
    setDuckMessages([]);
    setMissions([]);
    setAzaselMissions([]);
    setInjectedAudioFile(null);
    setStats(DEFAULT_STATS);
    localStorage.removeItem(STORAGE_KEYS.history);
    localStorage.removeItem(STORAGE_KEYS.stats);
    const freshTab = createTab('home', 'gameta://home', 'Inicio · GAMETA');
    setTabs([freshTab]);
    setActiveTabId(freshTab.id);
    setBurnNotice('Historial, chat y caché limpiados al instante.');
    setTimeout(() => setBurnNotice(null), 3000);
  };

  const activePageContext =
    currentTab?.kind === 'page' && currentTab.pageData
      ? {
          title: currentTab.pageData.title,
          url: currentTab.pageData.finalUrl,
          content: currentTab.pageData.plainText,
        }
      : null;

  const runGametaMission = useCallback(
    async (promptText: string, agentIdentity: 'gameta' | 'azasel' = 'gameta'): Promise<string | null> => {
      if (isMissionRunning) return null;
      const missionId = `msn-${Date.now()}`;
      const newMission: GametaMission = {
        id: missionId,
        prompt: promptText,
        steps: [],
        finalAnswer: '',
        tables: [],
        sources: [],
        totalBlockedDuringMission: 0,
        status: 'running',
        createdAt: Date.now(),
      };

      const setTargetMissions = agentIdentity === 'azasel' ? setAzaselMissions : setMissions;
      setTargetMissions((prev) => [newMission, ...prev]);
      setIsMissionRunning(true);
      let resolvedAnswer: string | null = null;

      try {
        const response = await fetch('/api/gameta-agent', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            prompt: promptText,
            autoOpenTabs: settings.autoOpenAgentTabs,
            agentIdentity,
            memoryContext: memoryContextString,
            currentPage: activePageContext || undefined,
          }),
        });

        if (!response.ok || !response.body) {
          const errJson = await response.json().catch(() => ({}));
          throw new Error((errJson as { error?: string }).error || 'Error al iniciar el superagente.');
        }

        const reader = response.body.getReader();
        const decoder = new TextDecoder();
        let buffer = '';

        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });
          const chunks = buffer.split('\n\n');
          buffer = chunks.pop() || '';

          for (const chunk of chunks) {
            if (!chunk.startsWith('data: ')) continue;
            const parsed = JSON.parse(chunk.slice(6)) as AgentStepEvent | { type: 'stream_end' };
            if (parsed.type === 'stream_end') continue;

            if (parsed.type === 'open_tab' && parsed.url && settings.autoOpenAgentTabs) {
              openNewTabWithUrl(parsed.url, parsed.title);
            }

            if (parsed.type === 'ad_blocked' && parsed.blockedCount) {
              setStats((prev) => ({
                ...prev,
                totalTrackersBlocked: prev.totalTrackersBlocked + parsed.blockedCount!,
              }));
            }

            if (parsed.type === 'answer' && parsed.detail) {
              resolvedAnswer = parsed.detail;
            }

            setTargetMissions((prev) =>
              prev.map((m) => {
                if (m.id !== missionId) return m;
                const nextSources = [...m.sources];
                if (parsed.url && !nextSources.some((s) => s.url === parsed.url)) {
                  nextSources.push({ title: parsed.title || parsed.url, url: parsed.url });
                }
                const nextTables = parsed.table ? [...m.tables, parsed.table] : m.tables;
                return {
                  ...m,
                  steps: [...m.steps, parsed],
                  tables: nextTables,
                  sources: nextSources,
                  totalBlockedDuringMission: m.totalBlockedDuringMission + (parsed.blockedCount || 0),
                  finalAnswer: parsed.type === 'answer' && parsed.detail ? parsed.detail : m.finalAnswer,
                  status:
                    parsed.type === 'answer'
                      ? 'completed'
                      : parsed.type === 'error'
                      ? 'error'
                      : m.status,
                };
              })
            );
          }
        }

        setTargetMissions((prev) =>
          prev.map((m) => (m.id === missionId && m.status === 'running' ? { ...m, status: 'completed' } : m))
        );
        return resolvedAnswer;
      } catch (err) {
        const errMsg = err instanceof Error ? err.message : 'Error en Superagente.';
        setTargetMissions((prev) =>
          prev.map((m) =>
            m.id === missionId
              ? {
                  ...m,
                  status: 'error',
                  steps: [
                    ...m.steps,
                    {
                      id: `err-${Date.now()}`,
                      type: 'error',
                      title: errMsg,
                      timestamp: Date.now(),
                    },
                  ],
                }
              : m
          )
        );
        return null;
      } finally {
        setIsMissionRunning(false);
      }
    },
    [activePageContext, isMissionRunning, memoryContextString, openNewTabWithUrl, settings.autoOpenAgentTabs]
  );

  const handleFileIntegrated = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setIsIntegratingFile(true);
    try {
      const lower = file.name.toLowerCase();
      const isAudio = file.type.startsWith('audio/') || /\.(mp3|wav|ogg|webm|m4a)$/.test(lower);
      const isVideo = file.type.startsWith('video/') || /\.(mp4|mov)$/.test(lower);
      const isHtml = file.type.includes('html') || /\.(html|htm)$/.test(lower);
      const isPdf = file.type === 'application/pdf' || lower.endsWith('.pdf');

      const readAsDataUrl = () =>
        new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(String(reader.result || ''));
          reader.onerror = () => reject(new Error('No se pudo leer el archivo.'));
          reader.readAsDataURL(file);
        });

      if (isAudio || isVideo) {
        const dataUrl = await readAsDataUrl();
        const newFile: IntegratedFile = {
          id: `up-${Date.now()}`,
          name: file.name,
          kind: isAudio ? 'audio' : 'video',
          size: file.size,
          mimeType: file.type || (isAudio ? 'audio/mpeg' : 'video/mp4'),
          mediaUrl: dataUrl,
          textContent: isAudio
            ? 'Archivo de voz integrado para reproducir o transcribir en el avatar Azasel IA.'
            : 'Video integrado en el navegador.',
          addedAt: Date.now(),
        };
        setIntegratedFiles((prev) => [newFile, ...prev]);
        if (isAudio) {
          setInjectedAudioFile(newFile);
          openOrFocusSpecialTab('azasel', 'gameta://azasel', 'Azasel IA · Voz en Vivo');
          setBurnNotice(`Voz "${file.name}" inyectada en Azasel IA.`);
        } else {
          openOrFocusSpecialTab('memory', 'gameta://memory', 'Memoria Integrada');
          setBurnNotice(`Archivo "${file.name}" integrado al navegador.`);
        }
      } else if (isPdf) {
        const dataUrl = await readAsDataUrl();
        const base64 = dataUrl.split(',')[1] || '';
        const res = await fetch('/api/extract-file', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ base64, mimeType: 'application/pdf', fileName: file.name }),
        });
        const data = (await res.json()) as { extractedText?: string; error?: string };
        const summary = res.ok && data.extractedText ? data.extractedText : `Documento PDF integrado: ${file.name}`;
        const newFile: IntegratedFile = {
          id: `up-${Date.now()}`,
          name: file.name,
          kind: 'document',
          size: file.size,
          mimeType: 'application/pdf',
          textContent: summary,
          addedAt: Date.now(),
        };
        setIntegratedFiles((prev) => [newFile, ...prev]);
        setMemoryFacts((prev) => [
          {
            id: `mem-${Date.now()}`,
            category: 'PDF Integrado',
            title: file.name,
            content: summary.slice(0, 2500),
            source: file.name,
            updatedAt: Date.now(),
          },
          ...prev,
        ]);
        openOrFocusSpecialTab('memory', 'gameta://memory', 'Memoria Integrada');
        setBurnNotice(`PDF "${file.name}" integrado en la memoria de Azasel y GAMETA.`);
      } else {
        const text = await file.text();
        const plainSummary = isHtml
          ? text.replace(/<script[\s\S]*?<\/script>/gi, '').replace(/<style[\s\S]*?<\/style>/gi, '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim()
          : text;
        const newFile: IntegratedFile = {
          id: `up-${Date.now()}`,
          name: file.name,
          kind: isHtml ? 'html' : 'data',
          size: file.size,
          mimeType: file.type || 'text/plain',
          textContent: plainSummary.slice(0, 1200),
          addedAt: Date.now(),
        };
        setIntegratedFiles((prev) => [newFile, ...prev]);
        setMemoryFacts((prev) => [
          {
            id: `mem-${Date.now()}`,
            category: isHtml ? 'HTML Integrado' : 'Archivo Integrado',
            title: file.name,
            content: plainSummary.slice(0, 2500),
            source: file.name,
            updatedAt: Date.now(),
          },
          ...prev,
        ]);
        openOrFocusSpecialTab('memory', 'gameta://memory', 'Memoria Integrada');
        setBurnNotice(`Archivo "${file.name}" integrado en la memoria del navegador.`);
      }
      setTimeout(() => setBurnNotice(null), 3500);
    } catch (err) {
      setBurnNotice(err instanceof Error ? err.message : 'No se pudo integrar el archivo.');
      setTimeout(() => setBurnNotice(null), 3500);
    } finally {
      setIsIntegratingFile(false);
    }
  };

  const isCurrentBookmarked = currentTab?.kind === 'page' && bookmarks.some((b) => b.url === currentTab.url);
  const currentBlockedItems = currentTab?.pageData?.blockedItems || [];
  const currentDomain =
    currentTab?.pageData?.domain ||
    (currentTab?.kind === 'search' ? 'duckduckgo.com' : 'gameta.local');

  return (
    <div className="h-screen w-screen overflow-hidden flex flex-col bg-[#F1F3F5] dark:bg-[#0D1117] text-slate-900 dark:text-slate-100 select-none">
      {/* Top Tab Strip */}
      <header className="flex items-center gap-2 px-3 pt-2 pb-1 bg-[#E7EAEE] dark:bg-[#0B0F14] border-b border-slate-300/70 dark:border-slate-800">
        <div className="flex items-center gap-1.5 overflow-x-auto flex-1 min-w-0">
          {tabs.map((tab) => {
            const active = tab.id === currentTab?.id;
            return (
              <div
                key={tab.id}
                onClick={() => setActiveTabId(tab.id)}
                role="tab"
                aria-selected={active}
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') setActiveTabId(tab.id);
                }}
                className={`group flex items-center gap-2 px-3 py-1.5 rounded-t-lg text-xs font-medium cursor-pointer max-w-[210px] min-w-[120px] transition-colors ${
                  active
                    ? 'bg-white dark:bg-[#161D26] text-slate-900 dark:text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:bg-white/60 dark:hover:bg-slate-800/60'
                }`}
              >
                <span className="truncate flex-1">{tab.title}</span>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleCloseTab(tab.id);
                  }}
                  className="h-4 w-4 rounded flex items-center justify-center text-slate-400 hover:text-slate-800 dark:hover:text-white hover:bg-slate-200 dark:hover:bg-slate-700"
                  aria-label={`Cerrar pestaña ${tab.title}`}
                >
                  <X className="h-3 w-3" />
                </button>
              </div>
            );
          })}
          <button
            type="button"
            onClick={handleNewTab}
            className="h-7 w-7 rounded-lg flex items-center justify-center text-slate-600 dark:text-slate-400 hover:bg-white/70 dark:hover:bg-slate-800 transition-colors shrink-0"
            title="Nueva pestaña"
            aria-label="Nueva pestaña"
          >
            <Plus className="h-4 w-4" />
          </button>
        </div>

        {/* Fire Button */}
        <button
          type="button"
          onClick={handleBurnAllData}
          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold text-[#DE5833] hover:bg-[#DE5833]/10 transition-colors whitespace-nowrap shrink-0"
          title="Quemar historial, chat y sesión al instante"
        >
          <Flame className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">Quemar datos</span>
        </button>
      </header>

      {/* Navigation & Omnibox Toolbar */}
      <div className="flex items-center gap-2 px-3 py-2 bg-white dark:bg-[#161D26] border-b border-slate-200 dark:border-slate-800">
        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={handleBack}
            disabled={!currentTab || currentTab.historyIndex <= 0}
            className="h-8 w-8 rounded-lg flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-35 transition-colors"
            aria-label="Atrás"
          >
            <ArrowLeft className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={handleForward}
            disabled={!currentTab || currentTab.historyIndex >= currentTab.historyStack.length - 1}
            className="h-8 w-8 rounded-lg flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-35 transition-colors"
            aria-label="Adelante"
          >
            <ArrowRight className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={handleReload}
            className="h-8 w-8 rounded-lg flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            aria-label="Recargar"
          >
            <RotateCw className={`h-4 w-4 ${currentTab?.isLoading ? 'animate-spin text-[#DE5833]' : ''}`} />
          </button>
          <button
            type="button"
            onClick={() => currentTab && void navigateUrlInTab(currentTab.id, 'gameta://home')}
            className="h-8 w-8 rounded-lg flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            aria-label="Inicio"
          >
            <Home className="h-4 w-4" />
          </button>
        </div>

        {/* Omnibox + Privacy Shield */}
        <div className="relative flex-1 min-w-0" ref={shieldWrapperRef}>
          <form
            onSubmit={handleOmniboxSubmit}
            className="flex items-center rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/70 focus-within:bg-white dark:focus-within:bg-slate-900 focus-within:border-[#DE5833] transition-colors"
          >
            <button
              type="button"
              onClick={() => setShieldOpen((o) => !o)}
              className="ml-1.5 px-2 py-1 rounded-lg flex items-center gap-1 text-emerald-700 dark:text-emerald-400 hover:bg-emerald-500/10 transition-colors shrink-0"
              title="Ver anuncios y rastreadores bloqueados"
              aria-label="Escudo de privacidad"
            >
              <ShieldCheck className="h-4 w-4" />
              {currentBlockedItems.length > 0 && (
                <span className="text-[11px] font-mono font-semibold tabular-nums">
                  {currentBlockedItems.length}
                </span>
              )}
            </button>

            <span className="mx-1 text-slate-400 shrink-0">
              {currentTab?.kind === 'page' ? <Lock className="h-3.5 w-3.5" /> : <Search className="h-3.5 w-3.5" />}
            </span>

            <input
              ref={omniboxRef}
              type="text"
              value={omniboxText}
              onChange={(e) => setOmniboxText(e.target.value)}
              placeholder="Busca en DuckDuckGo, escribe una URL o usa '!gameta ...' para modo automático"
              className="w-full py-1.5 px-2 bg-transparent text-xs md:text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none font-mono"
              aria-label="Barra de direcciones y búsqueda"
            />

            {currentTab?.kind === 'page' && (
              <button
                type="button"
                onClick={handleToggleBookmark}
                className="mr-1.5 h-7 w-7 rounded-lg flex items-center justify-center text-slate-400 hover:text-amber-500 transition-colors shrink-0"
                title={isCurrentBookmarked ? 'Quitar marcador' : 'Guardar marcador'}
                aria-label="Marcador"
              >
                <Star className={`h-4 w-4 ${isCurrentBookmarked ? 'fill-amber-400 text-amber-500' : ''}`} />
              </button>
            )}
          </form>

          <PrivacyShieldPopover
            isOpen={shieldOpen}
            onClose={() => setShieldOpen(false)}
            domain={currentDomain}
            httpsUpgraded={Boolean(currentTab?.pageData?.httpsUpgraded)}
            blockedItems={currentBlockedItems}
            stats={stats}
            settings={settings}
            onUpdateSettings={updateSettings}
          />
        </div>

        {/* Right Browser Controls */}
        <div className="flex items-center gap-1.5 shrink-0">
          <input
            ref={fileInputRef}
            type="file"
            accept=".html,.htm,.pdf,.txt,.md,.json,.csv,.mp3,.wav,.ogg,.webm,.m4a,.mp4"
            onChange={(e) => void handleFileIntegrated(e)}
            className="hidden"
          />

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            disabled={isIntegratingFile}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:border-[#DE5833] text-xs font-semibold text-slate-700 dark:text-slate-200 transition-colors whitespace-nowrap shrink-0"
            title="Integrar archivo HTML, PDF, texto o voz en el navegador"
          >
            <FileUp className="h-3.5 w-3.5 text-[#DE5833]" />
            <span className="hidden xl:inline">{isIntegratingFile ? 'Integrando...' : 'Integrar archivo'}</span>
          </button>

          <button
            type="button"
            onClick={() => openOrFocusSpecialTab('azasel', 'gameta://azasel', 'Azasel IA · Voz en Vivo')}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
              currentTab?.kind === 'azasel'
                ? 'bg-[#DE5833] text-white'
                : 'border border-slate-200 dark:border-slate-700 hover:border-[#DE5833] text-slate-700 dark:text-slate-200'
            }`}
            title="Abrir Azasel IA con Avatar de Video y Voz en Vivo"
          >
            <Mic className={`h-3.5 w-3.5 ${currentTab?.kind === 'azasel' ? 'text-white' : 'text-[#DE5833]'}`} />
            <span className="hidden md:inline">Azasel IA</span>
          </button>

          <button
            type="button"
            onClick={() => openOrFocusSpecialTab('welft', 'gameta://welft', 'WELFT Studio')}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
              currentTab?.kind === 'welft'
                ? 'bg-slate-900 text-white dark:bg-slate-700'
                : 'border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200'
            }`}
            title="Abrir navegador compañero SkanerAI WELFT Studio"
          >
            <Layers className="h-3.5 w-3.5 text-cyan-600 dark:text-cyan-400" />
            <span className="hidden lg:inline">WELFT</span>
          </button>

          <button
            type="button"
            onClick={() => openOrFocusSpecialTab('memory', 'gameta://memory', 'Memoria Integrada')}
            className="h-8 w-8 rounded-lg flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            title="Ver Memoria Integrada y Archivos"
            aria-label="Memoria Integrada"
          >
            <Brain className="h-4 w-4 text-amber-600 dark:text-amber-400" />
          </button>

          <button
            type="button"
            onClick={() => setGametaDrawerOpen((o) => !o)}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
              gametaDrawerOpen
                ? 'bg-[#DE5833] text-white'
                : 'bg-[#DE5833]/10 text-[#DE5833] hover:bg-[#DE5833]/20'
            }`}
          >
            <Bot className="h-3.5 w-3.5" />
            <span className="hidden md:inline">GAMETA Auto</span>
          </button>

          <button
            type="button"
            onClick={() => openOrFocusSpecialTab('duck-ai', 'gameta://duck-ai', 'Duck.ai Privado')}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-medium text-slate-700 dark:text-slate-200 transition-colors whitespace-nowrap shrink-0"
          >
            <MessageSquare className="h-3.5 w-3.5 text-[#DE5833]" />
            <span className="hidden xl:inline">Duck.ai</span>
          </button>

          <button
            type="button"
            onClick={() => updateSettings({ theme: settings.theme === 'dark' ? 'light' : 'dark' })}
            className="h-8 w-8 rounded-lg flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            title="Cambiar tema claro/oscuro"
            aria-label="Cambiar tema"
          >
            {settings.theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>

          <button
            type="button"
            onClick={() => openOrFocusSpecialTab('settings', 'gameta://settings', 'Ajustes')}
            className="h-8 w-8 rounded-lg flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            title="Ajustes y privacidad"
            aria-label="Ajustes"
          >
            <Settings className="h-4 w-4" />
          </button>
        </div>
      </div>

      {burnNotice && (
        <div className="px-4 py-1.5 bg-[#DE5833] text-white text-xs font-medium text-center">
          {burnNotice}
        </div>
      )}

      {/* Main Content Area + Optional GAMETA Split Drawer */}
      <div className="flex-1 min-h-0 flex overflow-hidden">
        <div className="relative flex-1 min-w-0 flex overflow-hidden bg-black">
          {/* Custom Wallpaper Layer */}
          <div className="pointer-events-none absolute inset-0 z-0 flex items-center justify-center bg-black overflow-hidden" aria-hidden="true">
            <img
              src="/assets/aistudio/Screenshot_2026-12-13-12-14-09-10_40deb401b9ffe8e1df2f1cc5ba480b12_fbc00d86.jpg"
              alt=""
              className="h-full w-full object-contain object-center opacity-95"
            />
            <div className="absolute inset-x-0 bottom-0 h-10 bg-gradient-to-t from-black to-transparent" />
            <div
              className={`absolute inset-0 transition-colors duration-200 ${
                currentTab?.kind === 'home'
                  ? 'bg-black/50'
                  : 'bg-[#FAFAFB]/92 dark:bg-[#0B0F14]/90 backdrop-blur-[2px]'
              }`}
            />
          </div>

          <main className="relative z-10 flex-1 min-w-0 overflow-y-auto select-text">
          {currentTab?.kind === 'home' && (
            <BrowserHomeView
              stats={stats}
              bookmarks={bookmarks}
              onSearch={(q) => void runSearchInTab(currentTab.id, q)}
              onNavigateUrl={(u) => void navigateUrlInTab(currentTab.id, u)}
              onLaunchGameta={(p) => {
                setGametaDrawerOpen(true);
                void runGametaMission(p);
              }}
              onOpenDuckAi={() => openOrFocusSpecialTab('duck-ai', 'gameta://duck-ai', 'Duck.ai Privado')}
              onOpenAzasel={() => openOrFocusSpecialTab('azasel', 'gameta://azasel', 'Azasel IA · Voz en Vivo')}
              onOpenWelft={() => openOrFocusSpecialTab('welft', 'gameta://welft', 'WELFT Studio')}
              onOpenMemory={() => openOrFocusSpecialTab('memory', 'gameta://memory', 'Memoria Integrada')}
              onTriggerFileUpload={() => fileInputRef.current?.click()}
            />
          )}

          {currentTab?.kind === 'search' && (
            <SearchResultsView
              query={currentTab.query || ''}
              data={currentTab.searchData}
              isLoading={currentTab.isLoading}
              error={currentTab.error}
              onOpenUrl={(u) => void navigateUrlInTab(currentTab.id, u)}
              onAskGameta={(p) => {
                setGametaDrawerOpen(true);
                void runGametaMission(p);
              }}
              onRetrySearch={(q) => void runSearchInTab(currentTab.id, q, false)}
            />
          )}

          {currentTab?.kind === 'page' && (
            <CleanReaderView
              page={currentTab.pageData}
              isLoading={currentTab.isLoading}
              error={currentTab.error}
              duckPlayerEnabled={settings.duckPlayerEnabled}
              onNavigateUrl={(u) => void navigateUrlInTab(currentTab.id, u)}
              onReload={handleReload}
              onInspectShield={() => setShieldOpen(true)}
              onAskGametaAboutPage={(page) => {
                setGametaDrawerOpen(true);
                void runGametaMission(`Analiza esta página (${page.finalUrl}) y resume los puntos más importantes en español.`);
              }}
              onAskDuckAiAboutPage={() => {
                openOrFocusSpecialTab('duck-ai', 'gameta://duck-ai', 'Duck.ai Privado');
              }}
            />
          )}

          {currentTab?.kind === 'duck-ai' && (
            <DuckAiView
              messages={duckMessages}
              persona={duckPersona}
              memoryContext={memoryContextString}
              activePageContext={
                tabs.find((t) => t.kind === 'page' && t.pageData)?.pageData
                  ? {
                      title: tabs.find((t) => t.kind === 'page' && t.pageData)!.pageData!.title,
                      url: tabs.find((t) => t.kind === 'page' && t.pageData)!.pageData!.finalUrl,
                      content: tabs.find((t) => t.kind === 'page' && t.pageData)!.pageData!.plainText,
                    }
                  : null
              }
              onChangePersona={setDuckPersona}
              onSetMessages={setDuckMessages}
              onClearChat={() => setDuckMessages([])}
            />
          )}

          {currentTab?.kind === 'gameta' && (
            <GametaAgentPanel
              missions={missions}
              isRunning={isMissionRunning}
              isFullTab
              autoOpenTabs={settings.autoOpenAgentTabs}
              activePageContext={activePageContext}
              onRunMission={(p) => void runGametaMission(p)}
              onToggleAutoOpenTabs={(v) => updateSettings({ autoOpenAgentTabs: v })}
              onOpenUrlInTab={openNewTabWithUrl}
            />
          )}

          {currentTab?.kind === 'azasel' && (
            <AzaselAgentView
              missions={azaselMissions}
              isRunning={isMissionRunning}
              autoOpenTabs={settings.autoOpenAgentTabs}
              memoryContext={memoryContextString}
              integratedAudioFiles={integratedFiles.filter((f) => f.kind === 'audio')}
              injectedAudioFile={injectedAudioFile}
              activePageContext={activePageContext}
              onRunAzaselMission={(p) => runGametaMission(p, 'azasel')}
              onOpenUrlInTab={openNewTabWithUrl}
              onTriggerFileUpload={() => fileInputRef.current?.click()}
              onOpenMemory={() => openOrFocusSpecialTab('memory', 'gameta://memory', 'Memoria Integrada')}
              onClearInjectedAudio={() => setInjectedAudioFile(null)}
            />
          )}

          {currentTab?.kind === 'welft' && (
            <WelftStudioView
              onSearch={(q) => void runSearchInTab(currentTab.id, q)}
              onNavigateUrl={(u) => void navigateUrlInTab(currentTab.id, u)}
              onOpenAzasel={() => openOrFocusSpecialTab('azasel', 'gameta://azasel', 'Azasel IA · Voz en Vivo')}
              onOpenMemory={() => openOrFocusSpecialTab('memory', 'gameta://memory', 'Memoria Integrada')}
              onTriggerFileUpload={() => fileInputRef.current?.click()}
            />
          )}

          {currentTab?.kind === 'memory' && (
            <MemoryAndFilesView
              facts={memoryFacts}
              files={integratedFiles}
              isIntegrating={isIntegratingFile}
              onTriggerUpload={() => fileInputRef.current?.click()}
              onAddFact={(fact) =>
                setMemoryFacts((prev) => [
                  { ...fact, id: `mem-${Date.now()}`, updatedAt: Date.now() },
                  ...prev,
                ])
              }
              onRemoveFact={(id) => setMemoryFacts((prev) => prev.filter((f) => f.id !== id))}
              onRemoveFile={(id) => setIntegratedFiles((prev) => prev.filter((f) => f.id !== id))}
              onOpenWelftStudio={() => openOrFocusSpecialTab('welft', 'gameta://welft', 'WELFT Studio')}
              onOpenAzasel={() => openOrFocusSpecialTab('azasel', 'gameta://azasel', 'Azasel IA · Voz en Vivo')}
              onInjectAudioToAzasel={(file) => {
                setInjectedAudioFile(file);
                openOrFocusSpecialTab('azasel', 'gameta://azasel', 'Azasel IA · Voz en Vivo');
              }}
            />
          )}

          {currentTab?.kind === 'settings' && (
            <SettingsView
              settings={settings}
              stats={stats}
              bookmarks={bookmarks}
              history={history}
              onUpdateSettings={updateSettings}
              onBurnAllData={handleBurnAllData}
              onRemoveBookmark={(id) => setBookmarks((prev) => prev.filter((b) => b.id !== id))}
              onNavigateUrl={(u) => {
                const targetTab = createTab('page', u, u);
                setTabs((prev) => [...prev, targetTab]);
                setActiveTabId(targetTab.id);
                void navigateUrlInTab(targetTab.id, u);
              }}
            />
          )}
          </main>
        </div>

        {gametaDrawerOpen && currentTab?.kind !== 'gameta' && (
          <aside className="w-[400px] xl:w-[440px] max-w-[90vw] shrink-0 h-full select-text">
            <GametaAgentPanel
              missions={missions}
              isRunning={isMissionRunning}
              autoOpenTabs={settings.autoOpenAgentTabs}
              activePageContext={activePageContext}
              onRunMission={(p) => void runGametaMission(p)}
              onToggleAutoOpenTabs={(v) => updateSettings({ autoOpenAgentTabs: v })}
              onOpenUrlInTab={openNewTabWithUrl}
              onExpandToTab={() => {
                setGametaDrawerOpen(false);
                openOrFocusSpecialTab('gameta', 'gameta://gameta', 'GAMETA Superagente');
              }}
              onCloseDrawer={() => setGametaDrawerOpen(false)}
            />
          </aside>
        )}
      </div>
    </div>
  );
}
