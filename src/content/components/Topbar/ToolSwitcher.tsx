import { useState, useRef, useEffect } from 'react';
import {
  SquaresFour,
  Crosshair,
  Eyedropper,
  Camera,
  Fire,
  MagnifyingGlass,
} from '@phosphor-icons/react';
import { useOverlayStore } from '../../stores/overlayStore';
import { useInspectStore } from '../../stores/inspectStore';
import { useSeoStore } from '../../stores/seoStore';

export default function ToolSwitcher() {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const { activeWorkspace, setActiveWorkspace, setLauncherVisible } =
    useOverlayStore();
  const { startInspecting } = useInspectStore();
  const openSeoModal = useSeoStore((s) => s.openModal);

  useEffect(() => {
    const handleClick = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, []);

  const handleOption = (workspace: 'inspect' | 'color' | 'heatmap' | 'seo') => {
    setOpen(false);
    setLauncherVisible(false);
    setActiveWorkspace(workspace);
    if (workspace === 'inspect') {
      startInspecting();
    }
    if (workspace === 'seo') {
      openSeoModal();
    }
  };

  const options = [
    {
      workspace: 'inspect' as const,
      icon: Crosshair,
      label: 'Inspect',
      key: 'I',
    },
    {
      workspace: 'color' as const,
      icon: Eyedropper,
      label: 'Color',
      key: 'P',
    },
    {
      workspace: 'inspect' as const,
      icon: Camera,
      label: 'Capture',
      key: 'C',
    },
    {
      workspace: 'heatmap' as const,
      icon: Fire,
      label: 'Heatmap',
      key: 'H',
    },
    {
      workspace: 'seo' as const,
      icon: MagnifyingGlass,
      label: 'SEO',
      key: 'S',
    },
  ];

  return (
    <div className="tool-switcher" ref={ref}>
      <button
        className={`tool-btn ${open ? 'active' : ''}`}
        title="Switch Tool"
        onClick={() => setOpen(!open)}
      >
        <SquaresFour weight="fill" size={16} />
      </button>
      {open && (
        <div className="popup-menu tool-switcher-menu">
          {options.map((opt) => {
            const Icon = opt.icon;
            const isActive = activeWorkspace === opt.workspace && opt.label !== 'Capture';
            return (
              <button
                key={opt.label}
                className={`popup-option ${isActive ? 'active' : ''}`}
                onClick={() => handleOption(opt.workspace)}
              >
                <Icon weight="fill" size={20} className="popup-option-icon" />
                <span>{opt.label}</span>
                <kbd className="popup-option-key">{opt.key}</kbd>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
