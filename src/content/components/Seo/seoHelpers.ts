import type { MetaData, HeaderInfo, HeaderWarning } from '../../stores/seoStore';

export function extractMetaData(): MetaData {
  const getMeta = (name: string): string | null => {
    const el = document.querySelector(`meta[name="${name}"]`) as HTMLMetaElement | null;
    return el?.content || null;
  };

  const getMetaProperty = (property: string): string | null => {
    const el = document.querySelector(`meta[property="${property}"]`) as HTMLMetaElement | null;
    return el?.content || null;
  };

  const charsetEl = document.querySelector('meta[charset]') as HTMLMetaElement | null;
  const charset = charsetEl?.getAttribute('charset') || null;

  const titleEl = document.querySelector('title');
  const title = titleEl?.textContent || null;

  const canonicalEl = document.querySelector('link[rel="canonical"]') as HTMLLinkElement | null;
  const canonical = canonicalEl?.href || null;

  const htmlLang = document.documentElement.lang || null;

  // Build SERP URL preview from current location
  const serpUrl = buildSerpUrl();

  return {
    charset,
    title,
    description: getMeta('description'),
    keywords: getMeta('keywords'),
    htmlLang,
    serpUrl,
    canonical,
    robots: getMeta('robots'),
    viewport: getMeta('viewport'),
    ogTitle: getMetaProperty('og:title'),
    ogDescription: getMetaProperty('og:description'),
    ogImage: getMetaProperty('og:image'),
    twitterCard: getMeta('twitter:card'),
    twitterTitle: getMeta('twitter:title'),
    twitterDescription: getMeta('twitter:description'),
    twitterImage: getMeta('twitter:image'),
    twitterSite: getMeta('twitter:site'),
    twitterCreator: getMeta('twitter:creator'),
    twitterUrl: getMeta('twitter:url'),
    twitterDomain: getMeta('twitter:domain'),
  };
}

export function extractHeaders(): { headers: HeaderInfo[]; warnings: HeaderWarning[] } {
  const elements = document.querySelectorAll('h1, h2, h3, h4, h5, h6');
  const headers: HeaderInfo[] = [];

  elements.forEach((el) => {
    // Skip headings inside the overlay
    if (el.closest('#fableforce-host')) return;
    const level = parseInt(el.tagName[1], 10);
    const text = (el.textContent || '').trim();
    if (text) {
      headers.push({ level, text });
    }
  });

  const warnings = computeHeaderWarnings(headers);
  return { headers, warnings };
}

function computeHeaderWarnings(headers: HeaderInfo[]): HeaderWarning[] {
  const warnings: HeaderWarning[] = [];

  const h1Count = headers.filter((h) => h.level === 1).length;
  if (h1Count === 0) {
    warnings.push({ type: 'no-h1', message: 'Missing h1 tag' });
  } else if (h1Count > 1) {
    warnings.push({ type: 'multiple-h1', message: `${h1Count} h1 tags found (should be 1)` });
  }

  // Check for skipped levels
  const usedLevels = [...new Set(headers.map((h) => h.level))].sort();
  for (let i = 1; i < usedLevels.length; i++) {
    if (usedLevels[i] - usedLevels[i - 1] > 1) {
      const skipped: number[] = [];
      for (let l = usedLevels[i - 1] + 1; l < usedLevels[i]; l++) {
        skipped.push(l);
      }
      warnings.push({
        type: 'skipped-level',
        message: `Skipped h${skipped.join(', h')} (h${usedLevels[i - 1]} → h${usedLevels[i]})`,
      });
    }
  }

  return warnings;
}

function buildSerpUrl(): string {
  try {
    const url = new URL(window.location.href);
    // Google SERP format: "https://www.example.com > path > page"
    const domain = url.hostname;
    const pathParts = url.pathname.split('/').filter(Boolean);
    if (pathParts.length === 0) return `https://${domain}`;
    return `https://${domain} > ${pathParts.join(' > ')}`;
  } catch {
    return window.location.href;
  }
}
