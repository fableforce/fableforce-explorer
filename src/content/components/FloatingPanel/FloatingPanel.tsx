import { useEffect, useRef, useCallback, useState, type ReactNode } from 'react';
import { X, CaretLeft } from '@phosphor-icons/react';

interface FloatingPanelProps {
  open: boolean;
  onClose: () => void;
  title: string;
  icon?: ReactNode;
  onBack?: () => void;
  children: ReactNode;
}

export default function FloatingPanel({
  open,
  onClose,
  title,
  icon,
  onBack,
  children,
}: FloatingPanelProps) {
  const panelRef = useRef<HTMLDivElement>(null);
  const dragState = useRef<{ startX: number; startY: number; origX: number; origY: number } | null>(null);
  const [position, setPosition] = useState<{ x: number; y: number } | null>(null);

  // Reset position when panel reopens
  useEffect(() => {
    if (open) setPosition(null);
  }, [open]);

  // Drag handlers
  const handleDragStart = useCallback((e: React.MouseEvent) => {
    // Don't drag if clicking a button
    if ((e.target as HTMLElement).closest('button')) return;

    const anchor = panelRef.current;
    if (!anchor) return;

    const rect = anchor.getBoundingClientRect();
    dragState.current = {
      startX: e.clientX,
      startY: e.clientY,
      origX: rect.left + rect.width / 2,
      origY: rect.top,
    };

    e.preventDefault();
  }, []);

  useEffect(() => {
    if (!open) return;

    const handleMouseMove = (e: MouseEvent) => {
      if (!dragState.current) return;
      const dx = e.clientX - dragState.current.startX;
      const dy = e.clientY - dragState.current.startY;
      setPosition({
        x: dragState.current.origX + dx,
        y: dragState.current.origY + dy,
      });
    };

    const handleMouseUp = () => {
      dragState.current = null;
    };

    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleMouseUp);
    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
    };
  }, [open]);

  // Close on Escape
  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (onBack) {
          onBack();
        } else {
          onClose();
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open, onClose, onBack]);

  // Close on click outside
  useEffect(() => {
    if (!open) return;
    const handleClick = (e: MouseEvent) => {
      if (panelRef.current && !panelRef.current.contains(e.target as Node)) {
        onClose();
      }
    };
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, [open, onClose]);

  if (!open) return null;

  const positionStyle = position
    ? { left: `${position.x}px`, top: `${position.y}px`, transform: 'translateX(-50%)' }
    : undefined;

  return (
    <div className="floating-panel-anchor" ref={panelRef} style={positionStyle}>
      <div className="floating-panel">
        <div
          className="floating-panel-header"
          onMouseDown={handleDragStart}
        >
          <div className="floating-panel-header-left">
            {onBack && (
              <button
                className="tool-btn"
                title="Back (Esc)"
                onClick={onBack}
              >
                <CaretLeft weight="bold" size={16} />
              </button>
            )}
            {icon}
            <span className="floating-panel-title">{title}</span>
          </div>
          <div className="floating-panel-header-right">
            <button className="tool-btn" title="Close (Esc)" onClick={onClose}>
              <X weight="fill" size={16} />
            </button>
          </div>
        </div>
        <div className="floating-panel-body">
          {children}
        </div>
      </div>
    </div>
  );
}
