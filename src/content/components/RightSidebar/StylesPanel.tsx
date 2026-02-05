import { useInspectStore } from '../../stores/inspectStore';

const IMPORTANT_PROPS = [
  'display', 'position', 'flex-direction', 'justify-content', 'align-items', 'gap',
  'width', 'height', 'margin', 'padding', 'border', 'border-radius',
  'font-size', 'font-weight', 'line-height', 'color', 'background-color', 'opacity', 'z-index',
];

export default function StylesPanel() {
  const selectedElement = useInspectStore((s) => s.selectedElement);

  if (!selectedElement) {
    return <div className="empty-message">Select an element to see styles</div>;
  }

  const computed = window.getComputedStyle(selectedElement);

  return (
    <div className="panel-content">
      <Section title="Layout">
        <div className="style-fields">
          <StyleField label="Display" value={computed.display} />
          <StyleField label="Position" value={computed.position} />
          <StyleField label="Width" value={computed.width} />
          <StyleField label="Height" value={computed.height} />
        </div>
      </Section>

      <Section title="Spacing">
        <BoxModel el={selectedElement} computed={computed} />
      </Section>

      <Section title="Typography">
        <div className="style-fields">
          <StyleField label="Font Size" value={computed.fontSize} />
          <StyleField label="Font Weight" value={computed.fontWeight} />
          <StyleField label="Line Height" value={computed.lineHeight} />
          <StyleField label="Font Family" value={computed.fontFamily.split(',')[0].trim().replace(/['"]/g, '')} />
        </div>
      </Section>

      <Section title="Colors">
        <div className="color-fields">
          <div className="color-field">
            <span className="color-swatch" style={{ background: computed.color }} />
            <span className="color-label">Color</span>
            <span className="color-value">{computed.color}</span>
          </div>
          <div className="color-field">
            <span className="color-swatch" style={{ background: computed.backgroundColor }} />
            <span className="color-label">Background</span>
            <span className="color-value">{computed.backgroundColor}</span>
          </div>
        </div>
      </Section>

      <Section title="Computed">
        <ComputedStyles computed={computed} />
      </Section>
    </div>
  );
}

function BoxModel({ el, computed }: { el: HTMLElement; computed: CSSStyleDeclaration }) {
  const mt = computed.marginTop;
  const mr = computed.marginRight;
  const mb = computed.marginBottom;
  const ml = computed.marginLeft;
  const pt = computed.paddingTop;
  const pr = computed.paddingRight;
  const pb = computed.paddingBottom;
  const pl = computed.paddingLeft;

  return (
    <div className="box-model">
      <div className="box-margin">
        <span className="box-label">margin</span>
        <div className="box-values">
          <span className="box-top">{mt}</span>
          <span className="box-right">{mr}</span>
          <span className="box-bottom">{mb}</span>
          <span className="box-left">{ml}</span>
        </div>
        <div className="box-padding">
          <span className="box-label">padding</span>
          <div className="box-values">
            <span className="box-top">{pt}</span>
            <span className="box-right">{pr}</span>
            <span className="box-bottom">{pb}</span>
            <span className="box-left">{pl}</span>
          </div>
          <div className="box-content">
            {Math.round(el.offsetWidth)} × {Math.round(el.offsetHeight)}
          </div>
        </div>
      </div>
    </div>
  );
}

function ComputedStyles({ computed }: { computed: CSSStyleDeclaration }) {
  const rows = IMPORTANT_PROPS.filter((prop) => {
    const val = computed.getPropertyValue(prop);
    return val && val !== 'none' && val !== 'auto' && val !== 'normal' && val !== '0px' && val !== 'rgba(0, 0, 0, 0)';
  });

  if (rows.length === 0) return <span className="empty-text">No notable styles</span>;

  return (
    <div className="computed-list">
      {rows.map((prop) => (
        <div key={prop} className="computed-row">
          <span className="computed-prop">{prop}:</span>
          <span className="computed-value">{computed.getPropertyValue(prop)}</span>
        </div>
      ))}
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
