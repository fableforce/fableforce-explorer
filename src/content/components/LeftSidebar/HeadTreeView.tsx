import { useState, useMemo } from 'react';
import { CaretRight } from '@phosphor-icons/react';

const HEAD_CATEGORIES: { key: string; label: string; selector: string }[] = [
  { key: 'title', label: 'Title', selector: 'title' },
  { key: 'meta', label: 'Meta', selector: 'meta' },
  { key: 'links', label: 'Links', selector: 'link' },
  { key: 'scripts', label: 'Scripts', selector: 'script' },
  { key: 'styles', label: 'Styles', selector: 'style' },
  { key: 'base', label: 'Base', selector: 'base' },
];

export default function HeadTreeView() {
  const { title, url, categories } = useMemo(() => ({
    title: document.title || '(untitled)',
    url: window.location.hostname + window.location.pathname,
    categories: HEAD_CATEGORIES.map((cat) => {
      const elements = Array.from(document.head.querySelectorAll(cat.selector)) as HTMLElement[];
      return { ...cat, elements };
    }).filter((cat) => cat.elements.length > 0),
  }), []);

  return (
    <div className="head-tree">
      <div className="head-info">
        <div className="head-info-title">{title}</div>
        <div className="head-info-url">{url}</div>
      </div>
      {categories.length === 0 ? (
        <div className="empty-message">No head elements found</div>
      ) : (
        categories.map((cat) => (
          <HeadCategory key={cat.key} label={cat.label} categoryKey={cat.key} elements={cat.elements} />
        ))
      )}
    </div>
  );
}

function HeadCategory({
  label,
  categoryKey,
  elements,
}: {
  label: string;
  categoryKey: string;
  elements: HTMLElement[];
}) {
  const [expanded, setExpanded] = useState(true);

  return (
    <div className="content-category">
      <div
        className="content-category-header"
        onClick={() => setExpanded(!expanded)}
      >
        <span className={`layer-arrow ${expanded ? 'expanded' : ''}`}>
          <CaretRight weight="bold" size={10} />
        </span>
        <span>{label}</span>
        <span className="content-category-count">({elements.length})</span>
      </div>
      {expanded && (
        <div className="content-category-items">
          {elements.map((el, i) => (
            <HeadItem key={`${categoryKey}-${i}`} el={el} categoryKey={categoryKey} />
          ))}
        </div>
      )}
    </div>
  );
}

function HeadItem({ el, categoryKey }: { el: HTMLElement; categoryKey: string }) {
  const itemLabel = getHeadLabel(el, categoryKey);
  const tag = el.tagName.toLowerCase();

  return (
    <div
      className="content-item"
      title={el.outerHTML}
      onClick={() => navigator.clipboard.writeText(el.outerHTML).catch(() => {})}
    >
      <span className="content-item-label">{itemLabel}</span>
      <span className="content-item-type">{tag}</span>
    </div>
  );
}

function getHeadLabel(el: HTMLElement, category: string): string {
  const truncate = (s: string, max = 60) =>
    s.length > max ? s.substring(0, max) + '...' : s;

  switch (category) {
    case 'title':
      return truncate(el.textContent || '(empty)');

    case 'meta': {
      const name = el.getAttribute('name');
      const property = el.getAttribute('property');
      const httpEquiv = el.getAttribute('http-equiv');
      const charset = el.getAttribute('charset');
      if (name) return truncate(`${name}: ${el.getAttribute('content') || ''}`);
      if (property) return truncate(`${property}: ${el.getAttribute('content') || ''}`);
      if (httpEquiv) return truncate(`http-equiv: ${httpEquiv}`);
      if (charset) return `charset: ${charset}`;
      return 'meta';
    }

    case 'links': {
      const rel = el.getAttribute('rel');
      const href = el.getAttribute('href') || '';
      const filename = href.split('/').pop()?.split('?')[0] || href;
      if (rel) return truncate(`${rel}: ${filename}`);
      return truncate(filename || 'link');
    }

    case 'scripts': {
      const src = el.getAttribute('src');
      if (src) {
        const filename = src.split('/').pop()?.split('?')[0] || src;
        return truncate(filename);
      }
      return `inline script (${(el.textContent || '').length} chars)`;
    }

    case 'styles':
      return `inline style (${(el.textContent || '').length} chars)`;

    case 'base':
      return truncate(el.getAttribute('href') || 'base');

    default:
      return el.tagName.toLowerCase();
  }
}
