/** Data extracted from an inspected element */
export interface ElementData {
  tagName: string;
  descriptor: string;
  selector: string;
  shortSelector: string | null;
  textContent: string;
  classes: string[];
  id: string | null;
  attributes: Record<string, string>;
  styles: Record<string, string>;
  dimensions: string;
  viewportPos: { vertical: string; horizontal: string; aboveFold: boolean };
  parentChain: string;
  html: string;
}

export function extractElementData(el: HTMLElement): ElementData {
  const tagName = el.tagName.toLowerCase();
  const classes = Array.from(el.classList);
  const id = el.id || null;

  let descriptor = tagName;
  if (id) descriptor += `#${id}`;
  if (classes.length > 0) descriptor += `.${classes.slice(0, 2).join('.')}`;

  let textContent = el.textContent?.trim() || '';
  if (textContent.length > 100) textContent = textContent.substring(0, 100) + '...';
  textContent = textContent.replace(/\s+/g, ' ');

  const rect = el.getBoundingClientRect();
  const dimensions = `${Math.round(rect.width)} × ${Math.round(rect.height)}`;
  const viewportPos = getViewportPosition(rect);
  const fullSelector = generateSelector(el);
  const shortSelector = generateShortSelector(el);

  return {
    tagName,
    descriptor,
    selector: fullSelector,
    shortSelector: shortSelector !== fullSelector ? shortSelector : null,
    textContent,
    classes,
    id,
    attributes: extractAllAttributes(el),
    styles: extractKeyStyles(el),
    dimensions,
    viewportPos,
    parentChain: getParentChain(el),
    html: getHtmlSnippet(el),
  };
}

function extractAllAttributes(el: HTMLElement): Record<string, string> {
  const attrs: Record<string, string> = {};
  for (const attr of el.attributes) {
    if (attr.name === 'class') continue;
    let value = attr.value;
    if (value.length > 80) value = value.substring(0, 80) + '...';
    attrs[attr.name] = value;
  }
  return attrs;
}

export function generateSelector(el: HTMLElement): string {
  if (el.id && document.querySelectorAll(`#${CSS.escape(el.id)}`).length === 1) {
    return `#${el.id}`;
  }

  const path: string[] = [];
  let current: HTMLElement | null = el;

  while (current && current !== document.body && current !== document.documentElement) {
    let segment = current.tagName.toLowerCase();

    if (current.id && document.querySelectorAll(`#${CSS.escape(current.id)}`).length === 1) {
      path.unshift(`#${current.id}`);
      break;
    }

    const cls = Array.from(current.classList)
      .filter((c) => !c.includes('__') || c.split('__').length <= 2)
      .slice(0, 2);

    if (cls.length > 0) {
      const classSelector = `${segment}.${cls.map((c) => CSS.escape(c)).join('.')}`;
      if (document.querySelectorAll(classSelector).length === 1) {
        path.unshift(classSelector);
        break;
      }
      segment = classSelector;
    }

    const parent = current.parentElement;
    if (parent) {
      const siblings = Array.from(parent.children).filter((c) => c.tagName === current!.tagName);
      if (siblings.length > 1) {
        segment += `:nth-child(${siblings.indexOf(current) + 1})`;
      }
    }

    path.unshift(segment);
    current = current.parentElement;
  }

  if (current === document.body || current === document.documentElement) {
    path.unshift('body');
  }

  return path.join(' > ');
}

function generateShortSelector(el: HTMLElement): string {
  if (el.id) return `#${el.id}`;

  for (const cls of el.classList) {
    if (document.querySelectorAll(`.${CSS.escape(cls)}`).length === 1) return `.${cls}`;
  }

  const tag = el.tagName.toLowerCase();
  for (const cls of el.classList) {
    const sel = `${tag}.${CSS.escape(cls)}`;
    if (document.querySelectorAll(sel).length === 1) return sel;
  }

  const testId =
    el.getAttribute('data-testid') || el.getAttribute('data-cy') || el.getAttribute('data-test');
  if (testId) return `[data-testid="${testId}"]`;

  return generateSelector(el);
}

function extractKeyStyles(el: HTMLElement): Record<string, string> {
  const computed = window.getComputedStyle(el);
  const styles: Record<string, string> = {};

  styles.display = computed.display;
  styles.position = computed.position;

  if (computed.display.includes('flex')) {
    styles['flex-direction'] = computed.flexDirection;
    styles['justify-content'] = computed.justifyContent;
    styles['align-items'] = computed.alignItems;
    if (computed.gap !== 'normal') styles.gap = computed.gap;
  }

  if (computed.display.includes('grid')) {
    styles['grid-template-columns'] = computed.gridTemplateColumns;
    if (computed.gap !== 'normal') styles.gap = computed.gap;
  }

  if (computed.margin !== '0px') styles.margin = computed.margin;
  if (computed.padding !== '0px') styles.padding = computed.padding;
  if (computed.borderWidth !== '0px')
    styles.border = `${computed.borderWidth} ${computed.borderStyle} ${computed.borderColor}`;

  styles.color = computed.color;
  if (computed.backgroundColor !== 'rgba(0, 0, 0, 0)') styles.background = computed.backgroundColor;

  styles['font-size'] = computed.fontSize;
  styles['font-weight'] = computed.fontWeight;
  styles['line-height'] = computed.lineHeight;
  if (computed.fontFamily)
    styles['font-family'] = computed.fontFamily.split(',')[0].trim().replace(/['"]/g, '');

  if (computed.opacity !== '1') styles.opacity = computed.opacity;
  if (computed.visibility !== 'visible') styles.visibility = computed.visibility;
  if (computed.zIndex !== 'auto') styles['z-index'] = computed.zIndex;
  if (computed.overflow !== 'visible') styles.overflow = computed.overflow;

  return styles;
}

function getViewportPosition(rect: DOMRect) {
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const vertical = rect.top < 0 ? 'above' : rect.bottom > vh ? 'below' : 'visible';
  const horizontal = rect.left < vw / 3 ? 'left' : rect.right > (vw * 2) / 3 ? 'right' : 'center';
  const aboveFold = rect.top < vh;
  return { vertical, horizontal, aboveFold };
}

function getParentChain(el: HTMLElement): string {
  const chain: string[] = [];
  let current = el.parentElement;
  let depth = 0;

  while (current && current !== document.body && depth < 5) {
    let desc = current.tagName.toLowerCase();
    if (current.id) {
      desc += `#${current.id}`;
    } else if (current.classList.length > 0) {
      const cls = Array.from(current.classList).find((c) => !c.match(/^[a-z]{1,3}$/));
      if (cls) desc += `.${cls}`;
    }
    chain.unshift(desc);
    current = current.parentElement;
    depth++;
  }

  chain.unshift(current !== document.body ? '...' : 'body');
  return chain.join(' > ');
}

function getHtmlSnippet(el: HTMLElement): string {
  let html = el.outerHTML;

  if (html.length > 400) {
    const clone = el.cloneNode(true) as HTMLElement;
    const truncate = (node: HTMLElement, d = 0) => {
      if (d > 1) {
        node.innerHTML = '...';
        return;
      }
      for (const child of Array.from(node.children) as HTMLElement[]) truncate(child, d + 1);
    };
    truncate(clone);
    html = clone.outerHTML;

    if (html.length > 400) {
      const match = el.outerHTML.match(/^<[^>]+>/);
      html = match ? match[0] + '...' : html.substring(0, 200) + '...';
    }
  }

  return html.replace(/></g, '>\n<');
}

/** Generate a stable ID for a DOM node (for tree expand state) */
export function generateNodeId(el: HTMLElement): string {
  const parts: string[] = [];
  let current: HTMLElement | null = el;
  let depth = 0;
  while (current && current !== document.documentElement && depth < 10) {
    const parent: HTMLElement | null = current.parentElement;
    const index = parent ? Array.from(parent.children).indexOf(current) : 0;
    parts.unshift(`${current.tagName}[${index}]`);
    current = parent;
    depth++;
  }
  return parts.join('/');
}
