import type { LinkInfo } from '../../stores/seoStore';

export function extractLinks(): LinkInfo[] {
  const anchors = Array.from(document.querySelectorAll('a[href]')) as HTMLAnchorElement[];
  const currentHost = window.location.hostname;
  const seen = new Set<string>();
  const links: LinkInfo[] = [];

  for (const a of anchors) {
    // Skip non-http links (mailto:, javascript:, tel:, #, etc.)
    let href: string;
    try {
      const url = new URL(a.href, window.location.origin);
      if (url.protocol !== 'http:' && url.protocol !== 'https:') continue;
      href = url.href;
    } catch {
      continue;
    }

    // Deduplicate by href
    if (seen.has(href)) continue;
    seen.add(href);

    const rel = (a.getAttribute('rel') || '').toLowerCase();
    const isNoFollow = rel.includes('nofollow');

    let hostMatch: boolean;
    try {
      hostMatch = new URL(href).hostname === currentHost;
    } catch {
      hostMatch = false;
    }

    const category = isNoFollow ? 'nofollow' : hostMatch ? 'internal' : 'external';

    const text = (a.textContent || '').trim().replace(/\s+/g, ' ');

    links.push({
      href,
      text: text.length > 120 ? text.substring(0, 120) + '...' : text,
      category,
      isNoFollow,
      statusCode: null,
    });
  }

  return links;
}

export function checkLinksStatus(
  hrefs: string[],
  onResult: (href: string, statusCode: number) => void,
  onDone: () => void,
): void {
  // Send to background for HEAD requests (avoids CORS)
  chrome.runtime.sendMessage(
    { type: 'CHECK_LINKS_STATUS', hrefs },
    (response: { results?: Record<string, number> }) => {
      if (response?.results) {
        for (const [href, code] of Object.entries(response.results)) {
          onResult(href, code);
        }
      }
      onDone();
    },
  );
}

export function openLinksInTabs(hrefs: string[]): void {
  chrome.runtime.sendMessage({ type: 'OPEN_LINKS_IN_TABS', hrefs });
}
