import { useRef, useEffect } from 'react';
import { CaretRight } from '@phosphor-icons/react';
import { useInspectStore } from '../../stores/inspectStore';
import { generateNodeId } from '../../utils/elementData';
import { isOverlayElement } from '../../utils/domHelpers';

const MAX_DEPTH = 15;

export default function DomTreeView() {
  const body = document.body;
  if (!body) return <span className="empty-text">No body element</span>;

  return (
    <div className="dom-tree">
      <DomNode el={body} depth={0} />
    </div>
  );
}

function DomNode({ el, depth }: { el: HTMLElement; depth: number }) {
  const selectedElement = useInspectStore((s) => s.selectedElement);
  const hoveredElement = useInspectStore((s) => s.hoveredElement);
  const inspecting = useInspectStore((s) => s.inspecting);
  const layersExpanded = useInspectStore((s) => s.layersExpanded);
  const toggleLayerExpanded = useInspectStore((s) => s.toggleLayerExpanded);
  const selectElement = useInspectStore((s) => s.selectElement);
  const setHoveredElement = useInspectStore((s) => s.setHoveredElement);

  const rowRef = useRef<HTMLDivElement>(null);

  if (depth > MAX_DEPTH) return null;

  const nodeId = generateNodeId(el);
  const isExpanded = layersExpanded.has(nodeId) || depth < 2;
  const isSelected = selectedElement === el;
  const isPreviewing = !inspecting && hoveredElement === el;

  // Scroll selected node into view in the layers panel
  useEffect(() => {
    if (isSelected && rowRef.current) {
      rowRef.current.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  }, [isSelected]);

  const tag = el.tagName.toLowerCase();
  const id = el.id || '';
  const classes = Array.from(el.classList).slice(0, 2);

  const children = Array.from(el.children).filter(
    (c): c is HTMLElement => c instanceof HTMLElement && !isOverlayElement(c),
  );
  const hasChildren = children.length > 0;

  const rowClasses = [
    'layer-row',
    isSelected && 'selected',
    isPreviewing && 'previewing',
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <div className="layer-node">
      <div
        ref={rowRef}
        className={rowClasses}
        style={{ paddingLeft: depth * 12 + 8 }}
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
        {hasChildren ? (
          <span
            className={`layer-arrow ${isExpanded ? 'expanded' : ''}`}
            onClick={(e) => {
              e.stopPropagation();
              toggleLayerExpanded(nodeId);
            }}
          >
            <CaretRight weight="bold" size={10} />
          </span>
        ) : (
          <span className="layer-arrow-placeholder" />
        )}
        <span className="layer-tag">{tag}</span>
        {id && <span className="layer-id">#{id}</span>}
        {classes.map((c) => (
          <span key={c} className="layer-class">
            .{c}
          </span>
        ))}
      </div>
      {hasChildren && isExpanded && (
        <div className="layer-children">
          {children.map((child) => (
            <DomNode key={generateNodeId(child)} el={child} depth={depth + 1} />
          ))}
        </div>
      )}
    </div>
  );
}
