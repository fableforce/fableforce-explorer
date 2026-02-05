import {
  Tag,
  LinkSimple,
  TextH,
  Browsers,
} from '@phosphor-icons/react';
import { useSeoStore } from '../../stores/seoStore';
import type { SeoView } from '../../stores/seoStore';

interface SeoCard {
  view: SeoView;
  icon: typeof Tag;
  label: string;
  enabled: boolean;
}

const cards: SeoCard[] = [
  { view: 'meta', icon: Tag, label: 'Meta', enabled: true },
  { view: 'links', icon: LinkSimple, label: 'Links', enabled: true },
  { view: 'headers', icon: TextH, label: 'Headers', enabled: true },
  { view: 'html', icon: Browsers, label: 'HTML Semantic\nElements', enabled: false },
];

export default function SeoCardGrid() {
  const setActiveView = useSeoStore((s) => s.setActiveView);

  return (
    <div className="seo-card-grid">
      {cards.map((card) => {
        const Icon = card.icon;
        return (
          <button
            key={card.view}
            className={`seo-card ${!card.enabled ? 'disabled' : ''}`}
            onClick={() => card.enabled && setActiveView(card.view)}
            disabled={!card.enabled}
          >
            <Icon weight="light" size={40} className="seo-card-icon" />
            <span className="seo-card-label">{card.label}</span>
          </button>
        );
      })}
    </div>
  );
}
