import type { IntegratedFile, MemoryFact } from '../types/browser';

export const AZASEL_AVATAR_VIDEO_URL =
  '/assets/aistudio/Meta_AI_AQOwz2U1UZXytMbfmXruKi34A1Vk3zVOL7gaNwuQk7uOcbANCqEgHbY5YKrC1X5ZX-rqvEGZQO_nsxv2GWZ_hEftswxDjKcSCx1cBzI_20261107_035320_94e27535.mp4';

export const WELFT_STUDIO_HTML_URL =
  '/assets/aistudio/skanerai-welft-browser-studio_a662688f.html';

export const MEMORY_PDF_URL =
  '/assets/aistudio/MEMORY__1__fd0b5838.pdf';

export const INITIAL_MEMORY_FACTS: MemoryFact[] = [
  {
    id: 'mem-ecosistema-sxcaner',
    category: 'Ecosistema',
    title: 'Nodos del ecosistema SXcaner y Sistemobile',
    content:
      'Red de plataformas conectadas: Sistemobile (sistemobile.ai.studio), MSNdigital (msn-digital.ai.studio, correo Scaner18@msndigital.com), SXcore AI SDK (scanrgeminymetastudio-269350978225.us-east1.run.app, basado en Google GenAI SDK con clave solo en servidor), Sistemobile Data Cloud / sistemobile DC (sistemobile-dc.ai.studio), SXcaner Company (sxcaner-company.ai.studio), Taller-SIM dev, ChaTLD SAI y Mobile Store.',
    source: 'MEMORY.md',
    updatedAt: 1765584000000,
  },
  {
    id: 'mem-welft-navexpace',
    category: 'Navegador',
    title: 'SkanerAI WELFT Browser Studio y NAVE xpace',
    content:
      'Navegador privado SkanerAI Incógnito · WELFT Browser Studio (MATRIX GROUP · SXC-NET) con acceso directo a Sistemobile, Chromeium, Google Integration Hub, modo privado y consola de superagentes. Se acompaña con GAMETA Browser y el buscador NAVE xpace.',
    source: 'MEMORY.md + WELFT HTML',
    updatedAt: 1765584000000,
  },
  {
    id: 'mem-ia-soe',
    category: 'Arquitectura IA',
    title: 'Visión IA SOE, Azasel IA y Superagentes',
    content:
      'IA SOE (IA + Sistema Operativo + Escaner): superagente navegador capaz de investigar, leer páginas limpias sin anuncios, coordinar bots (Telegram/WhatsApp, grupo andraeA tv, Gmerbot/Gamebot) y asistir con estadísticas SIMusa (nombre@SIMusa.ai). Azasel IA opera como superagente con avatar de video y voz en vivo.',
    source: 'MEMORY.md',
    updatedAt: 1765584000000,
  },
  {
    id: 'mem-preferencias',
    category: 'Preferencias',
    title: 'Idioma español, respuestas por voz y privacidad',
    content:
      'El usuario trabaja en web, prefiere explicaciones en español claro (no inglés), respuestas habladas en voz/audio además de texto para mayor comodidad visual, privacidad estricta y almacenamiento de credenciales exclusivamente en bóveda segura (nunca en chat ni memoria).',
    source: 'MEMORY.md',
    updatedAt: 1765584000000,
  },
  {
    id: 'mem-aeropuerto-bots',
    category: 'Plataforma',
    title: 'Aeropuerto de bots y Opnibotx AI',
    content:
      'Aeropuerto de bots integrado en Sistemobile y sistemobile DC (planes Free $0, Pro Creator $9.99/mo, VIP Studio $24.99/mo) junto con Opnibotx AI (sxcaner.obotxai.company, grupo Gamusa, compañía Sxcaner, marca rBots AI).',
    source: 'MEMORY.md',
    updatedAt: 1765584000000,
  },
];

export const INITIAL_INTEGRATED_FILES: IntegratedFile[] = [
  {
    id: 'file-welft-html',
    name: 'skanerai-welft-browser-studio.html',
    kind: 'html',
    size: 8420,
    mimeType: 'text/html',
    mediaUrl: WELFT_STUDIO_HTML_URL,
    textContent: 'SkanerAI Incógnito · WELFT Browser Studio (MATRIX GROUP · SXC-NET)',
    addedAt: 1765584000000,
  },
  {
    id: 'file-memory-pdf',
    name: 'MEMORY.md (MEMORY__1.pdf)',
    kind: 'document',
    size: 1094200,
    mimeType: 'application/pdf',
    mediaUrl: MEMORY_PDF_URL,
    textContent: 'Memoria completa de arquitectura SXcaner, Sistemobile, MSNdigital, IA SOE y preferencias del usuario.',
    addedAt: 1765584000000,
  },
  {
    id: 'file-azasel-video',
    name: 'Azasel_Avatar_Live.mp4',
    kind: 'video',
    size: 2450000,
    mimeType: 'video/mp4',
    mediaUrl: AZASEL_AVATAR_VIDEO_URL,
    textContent: 'Avatar de video animado para el superagente navegador Azasel IA.',
    addedAt: 1765584000000,
  },
];
