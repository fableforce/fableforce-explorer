import { MagnifyingGlass } from '@phosphor-icons/react';
import { useSeoStore } from '../../stores/seoStore';
import FloatingPanel from '../FloatingPanel/FloatingPanel';
import SeoCardGrid from './SeoCardGrid';
import MetaPanel from './MetaPanel';
import LinksPanel from './LinksPanel';
import HeadersPanel from './HeadersPanel';

const viewTitles: Record<string, string> = {
  grid: 'SEO',
  meta: 'Meta',
  links: 'Links',
  headers: 'Headers',
  html: 'HTML Semantic Elements',
};

export default function SeoModal() {
  const modalOpen = useSeoStore((s) => s.modalOpen);
  const activeView = useSeoStore((s) => s.activeView);
  const closeModal = useSeoStore((s) => s.closeModal);
  const setActiveView = useSeoStore((s) => s.setActiveView);

  return (
    <FloatingPanel
      open={modalOpen}
      onClose={closeModal}
      title={viewTitles[activeView]}
      icon={<MagnifyingGlass weight="bold" size={16} className="floating-panel-icon" />}
      onBack={activeView !== 'grid' ? () => setActiveView('grid') : undefined}
    >
      {activeView === 'grid' && <SeoCardGrid />}
      {activeView === 'meta' && <MetaPanel />}
      {activeView === 'links' && <LinksPanel />}
      {activeView === 'headers' && <HeadersPanel />}
    </FloatingPanel>
  );
}
