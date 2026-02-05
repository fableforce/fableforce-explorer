import { useInspectStore } from '../../stores/inspectStore';
import { useEffect, useRef, useState } from 'react';

interface HighlightBox {
  top: number;
  left: number;
  width: number;
  height: number;
  borderRadius: string;
  tagName: string;
}

export default function Highlight() {
  const { hoveredElement, selectedElement, inspecting } = useInspectStore();
  const [box, setBox] = useState<HighlightBox | null>(null);
  const rafRef = useRef<number>(0);

  // When inspecting: highlight hovered element
  // When not inspecting: highlight tree-hover (hoveredElement) or fall back to selected
  const targetElement = inspecting ? hoveredElement : (hoveredElement || selectedElement);

  useEffect(() => {
    if (!targetElement) {
      setBox(null);
      return;
    }

    const update = () => {
      const rect = targetElement.getBoundingClientRect();
      const computed = window.getComputedStyle(targetElement);
      const bw = 2; // border width offset

      const tlr = parseFloat(computed.borderTopLeftRadius) || 0;
      const trr = parseFloat(computed.borderTopRightRadius) || 0;
      const brr = parseFloat(computed.borderBottomRightRadius) || 0;
      const blr = parseFloat(computed.borderBottomLeftRadius) || 0;
      const hasRadius = tlr > 0 || trr > 0 || brr > 0 || blr > 0;

      const borderRadius = hasRadius
        ? `${tlr + bw}px ${trr + bw}px ${brr + bw}px ${blr + bw}px`
        : '2px';

      setBox({
        top: Math.round(rect.top) - bw,
        left: Math.round(rect.left) - bw,
        width: Math.round(rect.width) + bw * 2,
        height: Math.round(rect.height) + bw * 2,
        borderRadius,
        tagName: targetElement.tagName.toLowerCase(),
      });
    };

    update();

    // Re-position on scroll and resize
    const handleReposition = () => {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = requestAnimationFrame(update);
    };

    window.addEventListener('scroll', handleReposition, true);
    window.addEventListener('resize', handleReposition);

    return () => {
      cancelAnimationFrame(rafRef.current);
      window.removeEventListener('scroll', handleReposition, true);
      window.removeEventListener('resize', handleReposition);
    };
  }, [targetElement]);

  if (!box) return null;

  return (
    <div
      className="highlight-overlay"
      style={{
        position: 'fixed',
        top: box.top,
        left: box.left,
        width: box.width,
        height: box.height,
        borderRadius: box.borderRadius,
        pointerEvents: 'none',
      }}
    >
      <span className="highlight-tag">{box.tagName}</span>
    </div>
  );
}
