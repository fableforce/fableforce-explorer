import { useState, useRef, useEffect } from 'react';
import {
  Camera,
  Monitor,
  Article,
  Selection,
  FrameCorners,
} from '@phosphor-icons/react';

interface CaptureDropdownProps {
  onCaptureViewport: () => void;
  onCaptureFullPage: () => void;
  onCaptureElement: () => void;
  onCaptureArea: () => void;
}

export default function CaptureDropdown({
  onCaptureViewport,
  onCaptureFullPage,
  onCaptureElement,
  onCaptureArea,
}: CaptureDropdownProps) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClick = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, []);

  const handleOption = (fn: () => void) => {
    setOpen(false);
    fn();
  };

  return (
    <div className="capture-dropdown" ref={ref}>
      <button
        className={`tool-btn ${open ? 'active' : ''}`}
        title="Capture (C)"
        onClick={() => setOpen(!open)}
      >
        <Camera weight="fill" size={16} />
      </button>
      {open && (
        <div className="capture-menu">
          <button
            className="capture-option"
            onClick={() => handleOption(onCaptureViewport)}
          >
            <Monitor weight="fill" size={20} className="capture-icon" />
            <span>Capture viewport</span>
          </button>
          <button
            className="capture-option"
            onClick={() => handleOption(onCaptureFullPage)}
          >
            <Article weight="fill" size={20} className="capture-icon" />
            <span>Full page</span>
          </button>
          <button
            className="capture-option"
            onClick={() => handleOption(onCaptureElement)}
          >
            <Selection weight="fill" size={20} className="capture-icon" />
            <span>Selected element</span>
          </button>
          <button
            className="capture-option"
            onClick={() => handleOption(onCaptureArea)}
          >
            <FrameCorners weight="fill" size={20} className="capture-icon" />
            <span>Select area</span>
          </button>
        </div>
      )}
    </div>
  );
}
