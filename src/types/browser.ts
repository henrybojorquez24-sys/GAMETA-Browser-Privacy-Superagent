export type ThemeMode = 'light' | 'dark';

export type BlockerLevel = 'standard' | 'strict';

export interface PrivacySettings {
  blockerLevel: BlockerLevel;
  antiFingerprinting: boolean;
  stripUrlTrackers: boolean;
  duckPlayerEnabled: boolean;
  autoOpenAgentTabs: boolean;
  theme: ThemeMode;
}

export interface BlockedItem {
  id: string;
  target: string;
  category: 'ad-network' | 'tracker' | 'fingerprinting' | 'cookie-banner' | 'url-param' | 'iframe-ad';
  reason: string;
}

export interface SearchResultItem {
  title: string;
  url: string;
  displayUrl: string;
  snippet: string;
  strippedParams: number;
}

export interface InstantAnswer {
  heading: string;
  abstract: string;
  source: string;
  sourceUrl: string;
  image?: string;
}

export interface SearchResponse {
  query: string;
  instantAnswer: InstantAnswer | null;
  results: SearchResultItem[];
  relatedTopics: Array<{ text: string; url: string }>;
  blockedInSearch: number;
  error?: string;
}

export type ContentBlock =
  | { type: 'heading'; level: 1 | 2 | 3; text: string }
  | { type: 'paragraph'; text: string }
  | { type: 'quote'; text: string }
  | { type: 'code'; text: string }
  | { type: 'list'; items: string[] }
  | { type: 'image'; src: string; alt: string }
  | { type: 'link'; text: string; href: string };

export interface BrowsedPage {
  requestedUrl: string;
  finalUrl: string;
  domain: string;
  title: string;
  description: string;
  youtubeVideoId?: string;
  blocks: ContentBlock[];
  links: Array<{ text: string; href: string }>;
  plainText: string;
  blockedItems: BlockedItem[];
  strippedUrlParams: number;
  httpsUpgraded: boolean;
  loadTimeMs: number;
}

export type TabKind = 'home' | 'search' | 'page' | 'duck-ai' | 'gameta' | 'azasel' | 'welft' | 'memory' | 'settings';

export interface BrowserTab {
  id: string;
  title: string;
  kind: TabKind;
  url: string;
  query?: string;
  searchData?: SearchResponse;
  pageData?: BrowsedPage;
  integratedFileId?: string;
  isLoading?: boolean;
  error?: string;
  historyStack: Array<{ kind: TabKind; url: string; title: string; query?: string }>;
  historyIndex: number;
}

export interface BookmarkItem {
  id: string;
  title: string;
  url: string;
  addedAt: number;
}

export interface HistoryEntry {
  id: string;
  title: string;
  url: string;
  visitedAt: number;
  blockedCount: number;
}

export interface PrivacyStats {
  totalAdsBlocked: number;
  totalTrackersBlocked: number;
  totalParamsStripped: number;
  pagesCleaned: number;
}

export type DuckAiPersona = 'duck-ai' | 'muse-architect' | 'privacy-researcher';

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  persona?: DuckAiPersona;
  createdAt: number;
}

export interface AgentTableData {
  title: string;
  columns: string[];
  rows: string[][];
}

export interface AgentStepEvent {
  id: string;
  type: 'status' | 'tool_call' | 'tool_result' | 'ad_blocked' | 'table' | 'open_tab' | 'answer' | 'error';
  title: string;
  detail?: string;
  toolName?: string;
  url?: string;
  blockedCount?: number;
  table?: AgentTableData;
  timestamp: number;
}

export interface GametaMission {
  id: string;
  prompt: string;
  steps: AgentStepEvent[];
  finalAnswer: string;
  tables: AgentTableData[];
  sources: Array<{ title: string; url: string }>;
  totalBlockedDuringMission: number;
  status: 'running' | 'completed' | 'error';
  createdAt: number;
}

export type AzaselVoiceName = 'Fenrir' | 'Charon' | 'Kore' | 'Zephyr' | 'Puck';

export interface MemoryFact {
  id: string;
  category: string;
  title: string;
  content: string;
  source: string;
  updatedAt: number;
}

export interface IntegratedFile {
  id: string;
  name: string;
  kind: 'html' | 'audio' | 'video' | 'document' | 'data';
  size: number;
  mimeType: string;
  textContent?: string;
  mediaUrl?: string;
  addedAt: number;
}

