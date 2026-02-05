import { useInspectStore } from '../../stores/inspectStore';
import { extractElementData } from '../../utils/elementData';

export default function PropertiesPanel() {
  const selectedElement = useInspectStore((s) => s.selectedElement);

  if (!selectedElement) {
    return <div className="empty-message">Select an element to see properties</div>;
  }

  const data = extractElementData(selectedElement);

  return (
    <div className="panel-content">
      <Section title="Classes">
        {data.classes.length > 0 ? (
          <div className="class-tags">
            {data.classes.map((c) => (
              <span key={c} className="class-tag">{c}</span>
            ))}
          </div>
        ) : (
          <span className="empty-text">No classes</span>
        )}
      </Section>

      <Section title="Attributes">
        {Object.keys(data.attributes).length > 0 ? (
          <div className="attr-list">
            {Object.entries(data.attributes).map(([k, v]) => (
              <div key={k} className="attr-row">
                <span className="attr-name">{k}</span>
                <span className="attr-value">{v}</span>
              </div>
            ))}
          </div>
        ) : (
          <span className="empty-text">No attributes</span>
        )}
      </Section>

      <Section title="Text Content">
        <pre className="text-content">{data.textContent || '(empty)'}</pre>
      </Section>

      <Section title="HTML">
        <pre className="html-snippet">{data.html}</pre>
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
