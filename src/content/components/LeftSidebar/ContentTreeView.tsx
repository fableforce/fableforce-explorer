import { useState, useRef, useEffect, useMemo } from 'react';
import { CaretRight } from '@phosphor-icons/react';
import { useInspectStore } from '../../stores/inspectStore';
import { isOverlayElement, isVisibleElement } from '../../utils/domHelpers';

const CONTENT_CATEGORIES: { key: string; label: string; selector: string }[] = [
  { key: 'headings', label: 'Headings', selector: 'h1,h2,h3,h4,h5,h6' },
  { key: 'navigation', label: 'Navigation', selector: "nav, [role='navigation']" },
  { key: 'buttons', label: 'Buttons', selector: "button, [role='button'], input[type='submit'], input[type='button']" },
  { key: 'links', label: 'Links', selector: 'a[href]' },
  { key: 'images', label: 'Images', selector: "img, picture, [role='img']" },
  { key: 'forms', label: 'Forms', selector: 'form' },
  { key: 'inputs', label: 'Inputs', selector: "input:not([type='hidden']), textarea, select" },
  { key: 'lists', label: 'Lists', selector: 'ul, ol' },
  { key: 'sections', label: 'Sections', selector: 'section, article, main, aside, header, footer' },
  { key: 'text', label: 'Text', selector: 'p' },
];

const MAX_PER_CATEGORY = 50;

export default function ContentTreeView() {
  const categories = useMemo(() => CONTENT_CATEGORIES.map((cat) => {
    const elements = Array.from(document.querySelectorAll(cat.selector))
      .filter((el): el is HTMLElement => el instanceof HTMLElement && !isOverlayElement(el) && isVisibleElement(el))
      .slice(0, MAX_PER_CATEGORY);
    return { ...cat, elements };
  }).filter((cat) => cat.elements.length > 0), []);

  if (categories.length === 0) {
    return <div className="empty-message">No content elements found</div>;
  }

  return (
    <div className="content-tree">
      {categories.map((cat) => (
        <ContentCategory key={cat.key} label={cat.label} categoryKey={cat.key} elements={cat.elements} />
      ))}
    </div>
  );
}

function ContentCategory({
  label,
  categoryKey,
  elements,
}: {
  label: string;
  categoryKey: string;
  elements: HTMLElement[];
}) {
  const [expanded, setExpanded] = useState(true);
  const selectedElement = useInspectStore((s) => s.selectedElement);

  // Auto-expand category when a child element is selected
  useEffect(() => {
    if (selectedElement && elements.includes(selectedElement as HTMLElement)) {
      setExpanded(true);
    }
  }, [selectedElement, elements]);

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
            <ContentItem key={`${categoryKey}-${i}`} el={el} categoryKey={categoryKey} />
          ))}
        </div>
      )}
    </div>
  );
}

function ContentItem({ el, categoryKey }: { el: HTMLElement; categoryKey: string }) {
  const selectedElement = useInspectStore((s) => s.selectedElement);
  const hoveredElement = useInspectStore((s) => s.hoveredElement);
  const inspecting = useInspectStore((s) => s.inspecting);
  const selectElement = useInspectStore((s) => s.selectElement);
  const setHoveredElement = useInspectStore((s) => s.setHoveredElement);
  const rowRef = useRef<HTMLDivElement>(null);

  const isSelected = selectedElement === el;
  const isPreviewing = !inspecting && hoveredElement === el;

  // Scroll selected item into view
  useEffect(() => {
    if (isSelected && rowRef.current) {
      rowRef.current.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  }, [isSelected]);

  const itemLabel = getContentLabel(el, categoryKey);
  const tag = el.tagName.toLowerCase();

  const rowClasses = [
    'content-item',
    isSelected && 'selected',
    isPreviewing && 'previewing',
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <div
      ref={rowRef}
      className={rowClasses}
      onClick={(e) => {
        e.stopPropagation();
        selectElement(el);
      }}
      onMouseEnter={() => {
        if (!inspecting) setHoveredElement(el);
      }}
      onMouseLeave={() => {
        if (!inspecting) setHoveredElement(null);
      }}
    >
      <span className="content-item-label">{itemLabel}</span>
      <span className="content-item-type">{tag}</span>
    </div>
  );
}

function getContentLabel(el: HTMLElement, category: string): string {
  const truncate = (s: string, max = 60) =>
    s.length > max ? s.substring(0, max) + '...' : s;
  const text = (el.textContent || '').trim().replace(/\s+/g, ' ');

  switch (category) {
    case 'headings':
    case 'text':
      return truncate(text) || el.tagName.toLowerCase();

    case 'buttons':
      return truncate(
        text || el.getAttribute('aria-label') || el.getAttribute('title') || 'button',
      );

    case 'links': {
      if (text) return truncate(text);
      const img = el.querySelector('img');
      if (img?.alt) return truncate(img.alt);
      return truncate(el.getAttribute('aria-label') || el.getAttribute('href') || 'link');
    }

    case 'images': {
      const imgEl = el.tagName === 'IMG' ? (el as HTMLImageElement) : el.querySelector('img');
      if (imgEl?.alt) return truncate(imgEl.alt);
      if (imgEl?.src) {
        const filename = imgEl.src.split('/').pop()?.split('?')[0];
        if (filename) return truncate(filename);
      }
      return el.getAttribute('aria-label') || 'image';
    }

    case 'inputs': {
      const id = el.getAttribute('id');
      if (id) {
        const label = document.querySelector(`label[for="${CSS.escape(id)}"]`);
        if (label?.textContent) return truncate(label.textContent.trim());
      }
      return truncate(
        el.getAttribute('placeholder') ||
          el.getAttribute('aria-label') ||
          el.getAttribute('name') ||
          el.tagName.toLowerCase(),
      );
    }

    case 'forms':
    case 'sections': {
      const ariaLabel = el.getAttribute('aria-label');
      if (ariaLabel) return truncate(ariaLabel);
      const heading = el.querySelector('h1,h2,h3,h4,h5,h6');
      if (heading?.textContent) return truncate(heading.textContent.trim());
      return el.tagName.toLowerCase();
    }

    case 'lists':
      return `${el.children.length} items`;

    case 'navigation':
      return truncate(el.getAttribute('aria-label') || 'navigation');

    default:
      return truncate(text) || el.tagName.toLowerCase();
  }
}
