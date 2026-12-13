import * as cheerio from 'cheerio';
import dns from 'node:dns/promises';
import net from 'node:net';
import type {
  BlockedItem,
  BlockerLevel,
  BrowsedPage,
  ContentBlock,
  InstantAnswer,
  SearchResponse,
  SearchResultItem,
} from '../src/types/browser.ts';

const AD_NETWORK_DOMAINS = [
  'doubleclick.net',
  'googlesyndication.com',
  'googleadservices.com',
  'adservice.google.com',
  'googletagmanager.com',
  'googletagservices.com',
  'amazon-adsystem.com',
  'adnxs.com',
  'criteo.com',
  'criteo.net',
  'taboola.com',
  'outbrain.com',
  'pubmatic.com',
  'rubiconproject.com',
  'openx.net',
  'casalemedia.com',
  'advertising.com',
  'adsafeprotected.com',
  'moatads.com',
  'media.net',
  'revcontent.com',
  'mgid.com',
  'propellerads.com',
  'popads.net',
  'buysellads.com',
  'carbonads.net',
];

const TRACKER_DOMAINS = [
  'google-analytics.com',
  'analytics.google.com',
  'connect.facebook.net',
  'facebook.com/tr',
  'pixel.facebook.com',
  'analytics.tiktok.com',
  'bat.bing.com',
  'clarity.ms',
  'hotjar.com',
  'mixpanel.com',
  'segment.io',
  'segment.com',
  'amplitude.com',
  'fullstory.com',
  'logrocket.com',
  'mouseflow.com',
  'crazyegg.com',
  'quantserve.com',
  'scorecardresearch.com',
  'chartbeat.com',
  'newrelic.com',
  'nr-data.net',
  'sentry.io',
  'optimizely.com',
  'branch.io',
  'appsflyer.com',
  'adjust.com',
  'hubspot.com',
  'hs-scripts.com',
  'pardot.com',
  'marketo.net',
];

const FINGERPRINT_PATTERNS = [
  'fingerprintjs',
  'fpjs',
  'datadome',
  'perimeterx',
  'px-cdn',
  'device-fingerprint',
  'canvas-fingerprint',
  'audio-fingerprint',
];

const TRACKING_QUERY_PARAMS = new Set([
  'utm_source',
  'utm_medium',
  'utm_campaign',
  'utm_term',
  'utm_content',
  'utm_id',
  'fbclid',
  'gclid',
  'gclsrc',
  'dclid',
  'msclkid',
  'mc_cid',
  'mc_eid',
  'igshid',
  'ref_src',
  'ref_url',
  'yclid',
  '_hsenc',
  '_hsmi',
  'mkt_tok',
  'vero_id',
  'oly_anon_id',
  'oly_enc_id',
]);

function isPrivateOrBlockedIp(ip: string): boolean {
  if (net.isIPv4(ip)) {
    const parts = ip.split('.').map(Number);
    if (parts.length !== 4 || parts.some((n) => Number.isNaN(n))) return true;
    const [a, b] = parts;
    if (a === 0) return true; // 0.0.0.0/8
    if (a === 10) return true; // 10.0.0.0/8
    if (a === 127) return true; // 127.0.0.0/8 loopback
    if (a === 169 && b === 254) return true; // 169.254.0.0/16 link-local / metadata
    if (a === 172 && b >= 16 && b <= 31) return true; // 172.16.0.0/12
    if (a === 192 && b === 168) return true; // 192.168.0.0/16
    if (a === 100 && b >= 64 && b <= 127) return true; // 100.64.0.0/10 CGNAT
    if (a >= 224) return true; // multicast / reserved
    return false;
  }
  if (net.isIPv6(ip)) {
    const normalized = ip.toLowerCase();
    if (
      normalized === '::' ||
      normalized === '::1' ||
      normalized.startsWith('fe80:') ||
      normalized.startsWith('fc') ||
      normalized.startsWith('fd') ||
      normalized.startsWith('::ffff:')
    ) {
      if (normalized.startsWith('::ffff:')) {
        const mapped = normalized.slice(7);
        if (net.isIPv4(mapped)) return isPrivateOrBlockedIp(mapped);
      }
      return true;
    }
    return false;
  }
  return true;
}

export async function validatePublicUrl(rawUrl: string): Promise<URL> {
  let candidate = rawUrl.trim();
  if (!/^https?:\/\//i.test(candidate)) {
    candidate = `https://${candidate}`;
  }
  const parsed = new URL(candidate);
  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    throw new Error('Solo se permiten URLs http:// o https://');
  }
  if (parsed.username || parsed.password) {
    throw new Error('No se permiten credenciales incrustadas en la URL');
  }
  const hostname = parsed.hostname.toLowerCase();
  if (
    hostname === 'localhost' ||
    hostname.endsWith('.localhost') ||
    hostname.endsWith('.local') ||
    hostname.endsWith('.internal') ||
    hostname === '[::1]'
  ) {
    throw new Error('Acceso bloqueado a direcciones locales o internas');
  }

  if (net.isIP(hostname)) {
    if (isPrivateOrBlockedIp(hostname)) {
      throw new Error('Acceso bloqueado a direcciones IP privadas o reservadas');
    }
    return parsed;
  }

  const records = await dns.lookup(hostname, { all: true });
  if (!records || records.length === 0) {
    throw new Error(`No se pudo resolver el dominio: ${hostname}`);
  }
  for (const record of records) {
    if (isPrivateOrBlockedIp(record.address)) {
      throw new Error('El destino resuelve a una red privada no permitida');
    }
  }
  return parsed;
}

export function cleanTrackingParams(rawUrl: string): { cleanUrl: string; strippedCount: number } {
  try {
    const url = new URL(rawUrl);
    let strippedCount = 0;
    for (const key of [...url.searchParams.keys()]) {
      if (TRACKING_QUERY_PARAMS.has(key.toLowerCase()) || key.toLowerCase().startsWith('utm_')) {
        url.searchParams.delete(key);
        strippedCount += 1;
      }
    }
    return { cleanUrl: url.toString(), strippedCount };
  } catch {
    return { cleanUrl: rawUrl, strippedCount: 0 };
  }
}

export function extractYouTubeVideoId(urlStr: string): string | undefined {
  try {
    const url = new URL(urlStr);
    const host = url.hostname.toLowerCase().replace(/^www\./, '');
    if (host === 'youtube.com' || host === 'm.youtube.com' || host === 'music.youtube.com') {
      const v = url.searchParams.get('v');
      if (v && /^[a-zA-Z0-9_-]{6,20}$/.test(v)) return v;
      const parts = url.pathname.split('/').filter(Boolean);
      if ((parts[0] === 'embed' || parts[0] === 'shorts') && parts[1] && /^[a-zA-Z0-9_-]{6,20}$/.test(parts[1])) {
        return parts[1];
      }
    }
    if (host === 'youtu.be') {
      const id = url.pathname.slice(1).split('/')[0];
      if (id && /^[a-zA-Z0-9_-]{6,20}$/.test(id)) return id;
    }
  } catch {
    return undefined;
  }
  return undefined;
}

async function safeFetchWithRedirects(initialUrl: URL, maxBytes = 2_500_000): Promise<{ response: Response; finalUrl: string; httpsUpgraded: boolean }> {
  let currentUrl = initialUrl;
  let httpsUpgraded = false;

  if (currentUrl.protocol === 'http:') {
    const upgraded = new URL(currentUrl.toString());
    upgraded.protocol = 'https:';
    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 5000);
      const testRes = await fetch(upgraded.toString(), {
        method: 'GET',
        redirect: 'manual',
        signal: controller.signal,
        headers: {
          'User-Agent': 'Mozilla/5.0 (compatible; GAMETA-PrivacyBrowser/1.0; +https://duckduckgo.com)',
          Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
          'Accept-Language': 'es-ES,es;q=0.9,en;q=0.8',
          DNT: '1',
          'Sec-GPC': '1',
        },
      });
      clearTimeout(timeout);
      if (testRes.ok || (testRes.status >= 300 && testRes.status < 400)) {
        currentUrl = upgraded;
        httpsUpgraded = true;
        if (testRes.ok) {
          return { response: testRes, finalUrl: currentUrl.toString(), httpsUpgraded };
        }
      }
    } catch {
      // Fallback to original http if https upgrade fails
    }
  }

  for (let hop = 0; hop < 4; hop++) {
    await validatePublicUrl(currentUrl.toString());
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 10000);
    const res = await fetch(currentUrl.toString(), {
      method: 'GET',
      redirect: 'manual',
      signal: controller.signal,
      headers: {
        'User-Agent': 'Mozilla/5.0 (compatible; GAMETA-PrivacyBrowser/1.0; +https://duckduckgo.com)',
        Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
        'Accept-Language': 'es-ES,es;q=0.9,en;q=0.8',
        DNT: '1',
        'Sec-GPC': '1',
      },
    });
    clearTimeout(timeout);

    if (res.status >= 300 && res.status < 400) {
      const location = res.headers.get('location');
      if (!location) break;
      const nextUrl = new URL(location, currentUrl);
      currentUrl = await validatePublicUrl(nextUrl.toString());
      continue;
    }

    const contentLength = Number(res.headers.get('content-length') || '0');
    if (contentLength > maxBytes) {
      throw new Error('La página excede el límite seguro de tamaño (2.5 MB)');
    }
    return { response: res, finalUrl: currentUrl.toString(), httpsUpgraded };
  }

  throw new Error('Demasiadas redirecciones al cargar la página');
}

export async function searchDuckDuckGo(query: string): Promise<SearchResponse> {
  const trimmed = query.trim();
  if (!trimmed) {
    return { query: '', instantAnswer: null, results: [], relatedTopics: [], blockedInSearch: 0 };
  }

  let instantAnswer: InstantAnswer | null = null;
  const relatedTopics: Array<{ text: string; url: string }> = [];
  const results: SearchResultItem[] = [];
  let blockedInSearch = 0;

  // 1. DuckDuckGo Instant Answer JSON API
  try {
    const iaController = new AbortController();
    const iaTimer = setTimeout(() => iaController.abort(), 6000);
    const iaRes = await fetch(
      `https://api.duckduckgo.com/?q=${encodeURIComponent(trimmed)}&format=json&no_html=1&skip_disambig=1`,
      {
        signal: iaController.signal,
        headers: {
          'User-Agent': 'GAMETA-PrivacyBrowser/1.0',
          DNT: '1',
        },
      }
    );
    clearTimeout(iaTimer);
    if (iaRes.ok) {
      const iaJson = (await iaRes.json()) as {
        Heading?: string;
        AbstractText?: string;
        AbstractSource?: string;
        AbstractURL?: string;
        Image?: string;
        RelatedTopics?: Array<{ Text?: string; FirstURL?: string }>;
      };

      if (iaJson.AbstractText && iaJson.AbstractURL) {
        const cleaned = cleanTrackingParams(iaJson.AbstractURL);
        blockedInSearch += cleaned.strippedCount;
        let imageUrl: string | undefined;
        if (iaJson.Image && iaJson.Image.startsWith('/')) {
          imageUrl = `https://duckduckgo.com${iaJson.Image}`;
        } else if (iaJson.Image && iaJson.Image.startsWith('https://')) {
          imageUrl = iaJson.Image;
        }
        instantAnswer = {
          heading: iaJson.Heading || trimmed,
          abstract: iaJson.AbstractText,
          source: iaJson.AbstractSource || 'DuckDuckGo',
          sourceUrl: cleaned.cleanUrl,
          image: imageUrl,
        };
      }

      if (Array.isArray(iaJson.RelatedTopics)) {
        for (const topic of iaJson.RelatedTopics.slice(0, 6)) {
          if (topic.Text && topic.FirstURL) {
            relatedTopics.push({ text: topic.Text, url: topic.FirstURL });
          }
        }
      }
    }
  } catch {
    // Non-fatal if IA endpoint times out
  }

  // 2. DuckDuckGo HTML organic search (zero ads, clean organic extraction)
  try {
    const htmlController = new AbortController();
    const htmlTimer = setTimeout(() => htmlController.abort(), 8000);
    const ddgHtmlRes = await fetch(`https://html.duckduckgo.com/html/?q=${encodeURIComponent(trimmed)}`, {
      signal: htmlController.signal,
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/128.0.0.0 Safari/537.36',
        'Accept-Language': 'es-ES,es;q=0.9,en;q=0.8',
        DNT: '1',
        'Sec-GPC': '1',
      },
    });
    clearTimeout(htmlTimer);

    if (ddgHtmlRes.ok) {
      const html = await ddgHtmlRes.text();
      const $ = cheerio.load(html);

      // Count & drop sponsored/ad results if DuckDuckGo HTML returned any .result--ad
      const adCount = $('.result--ad, .badge--ad').length;
      blockedInSearch += adCount;

      $('.result')
        .not('.result--ad')
        .each((_idx, el) => {
          if (results.length >= 12) return;
          const linkEl = $(el).find('a.result__a').first();
          const title = linkEl.text().trim();
          let rawHref = linkEl.attr('href') || '';
          const snippet = $(el).find('.result__snippet').text().trim();

          if (!title || !rawHref) return;

          // Unwrap DuckDuckGo uddg redirect URL cleanly
          try {
            if (rawHref.startsWith('//')) rawHref = `https:${rawHref}`;
            const parsedHref = new URL(rawHref, 'https://duckduckgo.com');
            const uddg = parsedHref.searchParams.get('uddg');
            if (uddg) {
              rawHref = decodeURIComponent(uddg);
              blockedInSearch += 1; // stripped redirect tracker
            }
          } catch {
            return;
          }

          if (!/^https?:\/\//i.test(rawHref)) return;

          const { cleanUrl, strippedCount } = cleanTrackingParams(rawHref);
          blockedInSearch += strippedCount;

          let displayUrl = cleanUrl;
          try {
            const u = new URL(cleanUrl);
            displayUrl = `${u.hostname}${u.pathname === '/' ? '' : u.pathname}`;
          } catch {
            // keep cleanUrl
          }

          results.push({
            title,
            url: cleanUrl,
            displayUrl,
            snippet,
            strippedParams: strippedCount,
          });
        });
    }
  } catch {
    // Return whatever we gathered
  }

  return {
    query: trimmed,
    instantAnswer,
    results,
    relatedTopics,
    blockedInSearch,
  };
}

function classifyScriptOrSrc(src: string, content: string): BlockedItem | null {
  const lowerSrc = src.toLowerCase();
  const lowerContent = content.toLowerCase();

  for (const domain of AD_NETWORK_DOMAINS) {
    if (lowerSrc.includes(domain) || lowerContent.includes(domain)) {
      return {
        id: `ad-${Math.random().toString(36).slice(2, 9)}`,
        target: src || domain,
        category: 'ad-network',
        reason: `Red publicitaria bloqueada (${domain})`,
      };
    }
  }
  for (const domain of TRACKER_DOMAINS) {
    if (lowerSrc.includes(domain) || lowerContent.includes(domain)) {
      return {
        id: `trk-${Math.random().toString(36).slice(2, 9)}`,
        target: src || domain,
        category: 'tracker',
        reason: `Rastreador analítico bloqueado (${domain})`,
      };
    }
  }
  for (const pattern of FINGERPRINT_PATTERNS) {
    if (lowerSrc.includes(pattern) || lowerContent.includes(pattern)) {
      return {
        id: `fp-${Math.random().toString(36).slice(2, 9)}`,
        target: src || pattern,
        category: 'fingerprinting',
        reason: `Script de huella digital bloqueado (${pattern})`,
      };
    }
  }
  return null;
}

export async function browseAndStripAds(rawUrl: string, blockerLevel: BlockerLevel = 'strict'): Promise<BrowsedPage> {
  const start = Date.now();
  const validatedUrl = await validatePublicUrl(rawUrl);

  // Check if it's a YouTube watch/shorts URL for DuckPlayer ad-free viewing
  const directYtId = extractYouTubeVideoId(validatedUrl.toString());

  const { response, finalUrl, httpsUpgraded } = await safeFetchWithRedirects(validatedUrl);
  const contentType = (response.headers.get('content-type') || '').toLowerCase();

  if (!contentType.includes('text/html') && !contentType.includes('application/xhtml') && !contentType.includes('text/plain')) {
    throw new Error(`Tipo de contenido no compatible para lectura directa (${contentType || 'desconocido'})`);
  }

  const html = (await response.text()).slice(0, 2_500_000);
  const $ = cheerio.load(html);

  const blockedItems: BlockedItem[] = [];
  let strippedUrlParams = 0;

  // 1. Inspect and remove all scripts, tracking pixels, ad iframes, cookie banners
  $('script').each((_i, el) => {
    const src = $(el).attr('src') || '';
    const inline = $(el).html() || '';
    const classified = classifyScriptOrSrc(src, inline);
    if (classified) {
      blockedItems.push(classified);
    } else if (blockerLevel === 'strict' && src) {
      blockedItems.push({
        id: `scr-${Math.random().toString(36).slice(2, 9)}`,
        target: src,
        category: 'tracker',
        reason: 'Script de terceros bloqueado en modo estricto',
      });
    }
    $(el).remove();
  });

  // Remove tracking pixels (1x1 or hidden images)
  $('img').each((_i, el) => {
    const src = $(el).attr('src') || '';
    const w = $(el).attr('width');
    const h = $(el).attr('height');
    const lowerSrc = src.toLowerCase();
    const isPixelSize = (w === '1' || w === '0') && (h === '1' || h === '0');
    const isTrackerHost = TRACKER_DOMAINS.some((d) => lowerSrc.includes(d)) || AD_NETWORK_DOMAINS.some((d) => lowerSrc.includes(d));
    if (isPixelSize || isTrackerHost) {
      blockedItems.push({
        id: `px-${Math.random().toString(36).slice(2, 9)}`,
        target: src || 'pixel-1x1',
        category: 'tracker',
        reason: 'Píxel de seguimiento invisible eliminado',
      });
      $(el).remove();
    }
  });

  // Remove ad iframes & embeds
  $('iframe, ins.adsbygoogle').each((_i, el) => {
    const src = $(el).attr('src') || $(el).attr('data-ad-client') || 'ad-frame';
    blockedItems.push({
      id: `ifr-${Math.random().toString(36).slice(2, 9)}`,
      target: src,
      category: 'iframe-ad',
      reason: 'Contenedor de anuncio / iframe bloqueado',
    });
    $(el).remove();
  });

  // Remove cookie consent dialogs & ad containers
  const adSelectors = [
    '[class*="cookie-banner"]',
    '[id*="cookie-banner"]',
    '[id*="onetrust"]',
    '[class*="onetrust"]',
    '[id*="Cookiebot"]',
    '[class*="ad-container"]',
    '[class*="ad-banner"]',
    '[class*="advertisement"]',
    '[id*="google_ads"]',
    '[data-ad-slot]',
    'aside[class*="ad"]',
    'style',
    'noscript',
    'svg',
  ];
  for (const selector of adSelectors) {
    const matched = $(selector);
    if (matched.length > 0 && !['style', 'noscript', 'svg'].includes(selector)) {
      blockedItems.push({
        id: `dom-${Math.random().toString(36).slice(2, 9)}`,
        target: selector,
        category: selector.includes('cookie') || selector.includes('trust') ? 'cookie-banner' : 'ad-network',
        reason: `Elemento intrusivo eliminado (${matched.length})`,
      });
    }
    matched.remove();
  }

  // Extract metadata
  const title =
    $('meta[property="og:title"]').attr('content')?.trim() ||
    $('title').first().text().trim() ||
    validatedUrl.hostname;
  const description =
    $('meta[name="description"]').attr('content')?.trim() ||
    $('meta[property="og:description"]').attr('content')?.trim() ||
    '';

  const finalParsed = new URL(finalUrl);
  const youtubeVideoId = directYtId || extractYouTubeVideoId(finalUrl);

  if (youtubeVideoId) {
    blockedItems.push({
      id: `yt-${Math.random().toString(36).slice(2, 9)}`,
      target: 'youtube.com/ads-stream',
      category: 'ad-network',
      reason: 'Anuncios pre-roll y rastreadores de YouTube neutralizados por DuckPlayer',
    });
  }

  // Extract clean readable structured content blocks (no raw HTML injection!)
  const rootSelector = $('main').length > 0 ? $('main').first() : $('article').length > 0 ? $('article').first() : $('body');
  const blocks: ContentBlock[] = [];
  const links: Array<{ text: string; href: string }> = [];
  const seenText = new Set<string>();

  rootSelector.find('h1, h2, h3, p, blockquote, pre, ul, ol, img').each((_i, el) => {
    if (blocks.length >= 90) return;
    const tag = el.tagName.toLowerCase();

    if (tag === 'h1' || tag === 'h2' || tag === 'h3') {
      const text = $(el).text().replace(/\s+/g, ' ').trim();
      if (text.length > 1 && !seenText.has(text)) {
        seenText.add(text);
        blocks.push({ type: 'heading', level: tag === 'h1' ? 1 : tag === 'h2' ? 2 : 3, text });
      }
    } else if (tag === 'p') {
      const text = $(el).text().replace(/\s+/g, ' ').trim();
      if (text.length > 20 && !seenText.has(text)) {
        seenText.add(text);
        blocks.push({ type: 'paragraph', text });
      }
    } else if (tag === 'blockquote') {
      const text = $(el).text().replace(/\s+/g, ' ').trim();
      if (text.length > 10 && !seenText.has(text)) {
        seenText.add(text);
        blocks.push({ type: 'quote', text });
      }
    } else if (tag === 'pre') {
      const text = $(el).text().trim();
      if (text.length > 4 && text.length < 2000) {
        blocks.push({ type: 'code', text });
      }
    } else if (tag === 'ul' || tag === 'ol') {
      const items: string[] = [];
      $(el)
        .children('li')
        .each((_j, li) => {
          const itemText = $(li).text().replace(/\s+/g, ' ').trim();
          if (itemText.length > 2 && items.length < 15) items.push(itemText);
        });
      if (items.length > 0) {
        blocks.push({ type: 'list', items });
      }
    } else if (tag === 'img') {
      const rawSrc = $(el).attr('src') || $(el).attr('data-src') || '';
      if (!rawSrc || rawSrc.startsWith('data:')) return;
      try {
        const resolvedImg = new URL(rawSrc, finalUrl);
        if (resolvedImg.protocol === 'https:' || resolvedImg.protocol === 'http:') {
          const alt = ($(el).attr('alt') || title).trim();
          blocks.push({ type: 'image', src: resolvedImg.toString(), alt });
        }
      } catch {
        // ignore invalid image src
      }
    }
  });

  // Extract clean navigation links on the page
  $('a[href]').each((_i, el) => {
    if (links.length >= 30) return;
    const rawHref = $(el).attr('href') || '';
    const linkText = $(el).text().replace(/\s+/g, ' ').trim();
    if (!rawHref || rawHref.startsWith('#') || rawHref.toLowerCase().startsWith('javascript:') || linkText.length < 3) {
      return;
    }
    try {
      const resolved = new URL(rawHref, finalUrl);
      if (resolved.protocol !== 'http:' && resolved.protocol !== 'https:') return;
      const cleaned = cleanTrackingParams(resolved.toString());
      strippedUrlParams += cleaned.strippedCount;
      if (!links.some((l) => l.href === cleaned.cleanUrl)) {
        links.push({ text: linkText.slice(0, 90), href: cleaned.cleanUrl });
      }
    } catch {
      // skip invalid href
    }
  });

  if (strippedUrlParams > 0) {
    blockedItems.push({
      id: `prm-${Math.random().toString(36).slice(2, 9)}`,
      target: `${strippedUrlParams} parámetros (utm/fbclid/gclid)`,
      category: 'url-param',
      reason: 'Parámetros de rastreo eliminados de los enlaces de la página',
    });
  }

  const plainText = blocks
    .map((b) => {
      if (b.type === 'list') return b.items.map((item) => `- ${item}`).join('\n');
      if (b.type === 'image') return '';
      if (b.type === 'link') return `${b.text} (${b.href})`;
      return b.text;
    })
    .filter(Boolean)
    .join('\n\n')
    .slice(0, 12000);

  return {
    requestedUrl: rawUrl,
    finalUrl,
    domain: finalParsed.hostname,
    title,
    description,
    youtubeVideoId,
    blocks,
    links,
    plainText: plainText || description || title,
    blockedItems,
    strippedUrlParams,
    httpsUpgraded,
    loadTimeMs: Date.now() - start,
  };
}
