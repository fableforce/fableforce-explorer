import { useInspectStore } from '../../stores/inspectStore';
import { extractElementData } from '../../utils/elementData';

export default function InspectorPanel() {
  const selectedElement = useInspectStore((s) => s.selectedElement);

  if (!selectedElement) {
    return <div className="empty-message">Select an element to inspect</div>;
  }

  const data = extractElementData(selectedElement);

  return (
    <div className="panel-content">
      <Section title="Element">
        <div className="element-descriptor">
          <span className="element-tag">{data.tagName}</span>
          {data.id && <span className="element-id">#{data.id}</span>}
          {data.classes.slice(0, 3).map((c) => (
            <span key={c} className="element-class">.{c}</span>
          ))}
        </div>
      </Section>

      <Section title="Selector">
        <code className="selector-text">{data.shortSelector || data.selector}</code>
      </Section>

      <Section title="Dimensions">
        <span className="dim-value">{data.dimensions}</span>
      </Section>

      <Section title="Position">
        <span className="dim-value">
          {data.viewportPos.horizontal}, {data.viewportPos.aboveFold ? 'above fold' : 'below fold'}
        </span>
      </Section>
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="section">
      <div className="section-header">{title}</div>
      <div className="section-body">{children}</div>
    </div>
  );
}
