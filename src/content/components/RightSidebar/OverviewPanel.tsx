import { useInspectStore } from '../../stores/inspectStore';
import { extractElementData } from '../../utils/elementData';

export default function OverviewPanel() {
  const selectedElement = useInspectStore((s) => s.selectedElement);

  if (!selectedElement) {
    return <div className="empty-message">Select an element to see overview</div>;
  }

  const data = extractElementData(selectedElement);
  const computed = window.getComputedStyle(selectedElement);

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

      <Section title="Layout">
        <div className="style-fields">
          <StyleField label="Display" value={computed.display} />
          <StyleField label="Position" value={computed.position} />
          <StyleField label="Width" value={computed.width} />
          <StyleField label="Height" value={computed.height} />
        </div>
      </Section>

      <Section title="Typography">
        <div className="style-fields">
          <StyleField label="Font" value={computed.fontFamily.split(',')[0].trim().replace(/['"]/g, '')} />
          <StyleField label="Size" value={computed.fontSize} />
          <StyleField label="Weight" value={computed.fontWeight} />
          <StyleField label="Line Height" value={computed.lineHeight} />
        </div>
      </Section>

      <Section title="Colors">
        <div className="color-fields">
          <div className="color-field">
            <span className="color-swatch" style={{ background: computed.color }} />
            <span className="color-label">Color</span>
            <span className="color-value">{computed.color}</span>
          </div>
          {computed.backgroundColor !== 'rgba(0, 0, 0, 0)' && (
            <div className="color-field">
              <span className="color-swatch" style={{ background: computed.backgroundColor }} />
              <span className="color-label">Background</span>
              <span className="color-value">{computed.backgroundColor}</span>
            </div>
          )}
        </div>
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

function StyleField({ label, value }: { label: string; value: string }) {
  return (
    <div className="style-field">
      <span className="style-label">{label}</span>
      <span className="style-value">{value}</span>
    </div>
  );
}
