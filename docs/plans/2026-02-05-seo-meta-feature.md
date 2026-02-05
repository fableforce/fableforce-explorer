# SEO Meta Feature Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Add an SEO workspace with a modal that shows a card grid (Meta/Links/Headers/HTML Semantic Elements), starting with the Meta detail view that extracts and displays all meta tag information from the current page.

**Architecture:** SEO is a new workspace type that opens a full-screen modal (same pattern as HeatmapModal). The modal has two views: a card grid picker and drill-down detail views. A Zustand store manages modal state and extracted meta data. A utility function reads meta tags from the host page's `document.head`.

**Tech Stack:** React 19, TypeScript, Zustand 5, @phosphor-icons/react, CSS custom properties (existing design tokens)

---

### Task 1: Create SEO Zustand Store

**Files:**
- Create: `src/content/stores/seoStore.ts`

**Step 1: Create the store**

```typescript
import { create } from 'zustand';

type SeoView = 'grid' | 'meta' | 'links' | 'headers' | 'html';

interface MetaData {
  charset: string | null;
  title: string | null;
  description: string | null;
  keywords: string | null;
  htmlLang: string | null;
  serpUrl: string | null;
  canonical: string | null;
  robots: string | null;
  viewport: string | null;
  ogTitle: string | null;
  ogDescription: string | null;
  ogImage: string | null;
  twitterCard: string | null;
  twitterTitle: string | null;
  twitterDescription: string | null;
  twitterImage: string | null;
  twitterSite: string | null;
  twitterCreator: string | null;
  twitterUrl: string | null;
  twitterDomain: string | null;
}

interface SeoState {
  modalOpen: boolean;
  activeView: SeoView;
  metaData: MetaData;

  openModal: () => void;
  closeModal: () => void;
  setActiveView: (view: SeoView) => void;
  setMetaData: (data: MetaData) => void;
}

const emptyMetaData: MetaData = {
  charset: null,
  title: null,
  description: null,
  keywords: null,
  htmlLang: null,
  serpUrl: null,
  canonical: null,
  robots: null,
  viewport: null,
  ogTitle: null,
  ogDescription: null,
  ogImage: null,
  twitterCard: null,
  twitterTitle: null,
  twitterDescription: null,
  twitterImage: null,
  twitterSite: null,
  twitterCreator: null,
  twitterUrl: null,
  twitterDomain: null,
};

export type { MetaData, SeoView };

export const useSeoStore = create<SeoState>((set) => ({
  modalOpen: false,
  activeView: 'grid',
  metaData: { ...emptyMetaData },

  openModal: () => set({ modalOpen: true, activeView: 'grid' }),
  closeModal: () => set({ modalOpen: false, activeView: 'grid', metaData: { ...emptyMetaData } }),
  setActiveView: (view) => set({ activeView: view }),
  setMetaData: (data) => set({ metaData: data }),
}));
```

**Step 2: Verify no TypeScript errors**

Run: `npx tsc --noEmit --pretty 2>&1 | head -20`
Expected: No errors related to seoStore.ts

---

### Task 2: Create SEO Helpers (Meta Extraction Utility)

**Files:**
- Create: `src/content/components/Seo/seoHelpers.ts`

**Step 1: Create the meta extraction utility**

```typescript
import type { MetaData } from '../../stores/seoStore';

export function extractMetaData(): MetaData {
  const getMeta = (name: string): string | null => {
    const el = document.querySelector(`meta[name="${name}"]`) as HTMLMetaElement | null;
    return el?.content || null;
  };

  const getMetaProperty = (property: string): string | null => {
    const el = document.querySelector(`meta[property="${property}"]`) as HTMLMetaElement | null;
    return el?.content || null;
  };

  const charsetEl = document.querySelector('meta[charset]') as HTMLMetaElement | null;
  const charset = charsetEl?.getAttribute('charset') || null;

  const titleEl = document.querySelector('title');
  const title = titleEl?.textContent || null;

  const canonicalEl = document.querySelector('link[rel="canonical"]') as HTMLLinkElement | null;
  const canonical = canonicalEl?.href || null;

  const htmlLang = document.documentElement.lang || null;

  // Build SERP URL preview from current location
  const serpUrl = buildSerpUrl();

  return {
    charset,
    title,
    description: getMeta('description'),
    keywords: getMeta('keywords'),
    htmlLang,
    serpUrl,
    canonical,
    robots: getMeta('robots'),
    viewport: getMeta('viewport'),
    ogTitle: getMetaProperty('og:title'),
    ogDescription: getMetaProperty('og:description'),
    ogImage: getMetaProperty('og:image'),
    twitterCard: getMeta('twitter:card'),
    twitterTitle: getMeta('twitter:title'),
    twitterDescription: getMeta('twitter:description'),
    twitterImage: getMeta('twitter:image'),
    twitterSite: getMeta('twitter:site'),
    twitterCreator: getMeta('twitter:creator'),
    twitterUrl: getMeta('twitter:url'),
    twitterDomain: getMeta('twitter:domain'),
  };
}

function buildSerpUrl(): string {
  try {
    const url = new URL(window.location.href);
    // Google SERP format: "https://www.example.com > path > page"
    const domain = url.hostname;
    const pathParts = url.pathname.split('/').filter(Boolean);
    if (pathParts.length === 0) return `https://${domain}`;
    return `https://${domain} > ${pathParts.join(' > ')}`;
  } catch {
    return window.location.href;
  }
}
```

**Step 2: Verify no TypeScript errors**

Run: `npx tsc --noEmit --pretty 2>&1 | head -20`
Expected: No errors

---

### Task 3: Create SEO Card Grid Component

**Files:**
- Create: `src/content/components/Seo/SeoCardGrid.tsx`

**Step 1: Create the card grid component**

The reference UI shows a 2x2 grid of cards with icons and labels. Only "Meta" is functional for now; the other 3 are placeholder (disabled/coming soon).

```tsx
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
  { view: 'links', icon: LinkSimple, label: 'Links', enabled: false },
  { view: 'headers', icon: TextH, label: 'Headers', enabled: false },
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
```

**Step 2: Verify no TypeScript errors**

Run: `npx tsc --noEmit --pretty 2>&1 | head -20`

---

### Task 4: Create Meta Panel Component

**Files:**
- Create: `src/content/components/Seo/MetaPanel.tsx`

**Step 1: Create the meta detail view**

This displays all extracted meta fields as a scrollable list of label-value rows. Title and Description show character counts.

```tsx
import { useEffect } from 'react';
import { useSeoStore } from '../../stores/seoStore';
import { extractMetaData } from './seoHelpers';

interface MetaRowProps {
  label: string;
  value: string | null;
  charCount?: { current: number; max: number };
}

function MetaRow({ label, value, charCount }: MetaRowProps) {
  const hasValue = value !== null && value !== '';

  return (
    <div className="seo-meta-row">
      <div className="seo-meta-label">
        {label}
        {charCount && hasValue && (
          <span className={`seo-meta-count ${charCount.current > charCount.max ? 'over' : ''}`}>
            {charCount.current} / {charCount.max}
          </span>
        )}
      </div>
      <div className={`seo-meta-value ${!hasValue ? 'missing' : ''}`}>
        {hasValue ? value : `Can't find ${label}`}
      </div>
    </div>
  );
}

export default function MetaPanel() {
  const metaData = useSeoStore((s) => s.metaData);
  const setMetaData = useSeoStore((s) => s.setMetaData);

  useEffect(() => {
    const data = extractMetaData();
    setMetaData(data);
  }, [setMetaData]);

  return (
    <div className="seo-meta-panel">
      <div className="seo-meta-section">
        <div className="seo-meta-section-header">General</div>
        <MetaRow label="Charset" value={metaData.charset} />
        <MetaRow
          label="Title"
          value={metaData.title}
          charCount={metaData.title ? { current: metaData.title.length, max: 60 } : undefined}
        />
        <MetaRow
          label="Description"
          value={metaData.description}
          charCount={metaData.description ? { current: metaData.description.length, max: 160 } : undefined}
        />
        <MetaRow label="Keywords" value={metaData.keywords} />
        <MetaRow label="HTML Lang" value={metaData.htmlLang} />
      </div>

      <div className="seo-meta-section">
        <div className="seo-meta-section-header">Search Engine</div>
        <MetaRow label="SERP URL Preview" value={metaData.serpUrl} />
        <MetaRow label="Canonical Tag" value={metaData.canonical} />
        <MetaRow label="Robots" value={metaData.robots} />
        <MetaRow label="Viewport" value={metaData.viewport} />
      </div>

      <div className="seo-meta-section">
        <div className="seo-meta-section-header">Open Graph</div>
        <MetaRow label="OG Title" value={metaData.ogTitle} />
        <MetaRow label="OG Description" value={metaData.ogDescription} />
        <MetaRow label="OG Image" value={metaData.ogImage} />
      </div>

      <div className="seo-meta-section">
        <div className="seo-meta-section-header">Twitter Card</div>
        <MetaRow label="Twitter Card" value={metaData.twitterCard} />
        <MetaRow label="Twitter Title" value={metaData.twitterTitle} />
        <MetaRow label="Twitter Description" value={metaData.twitterDescription} />
        <MetaRow label="Twitter Image" value={metaData.twitterImage} />
        <MetaRow label="Twitter Site" value={metaData.twitterSite} />
        <MetaRow label="Twitter Creator" value={metaData.twitterCreator} />
        <MetaRow label="Twitter URL" value={metaData.twitterUrl} />
        <MetaRow label="Twitter Domain" value={metaData.twitterDomain} />
      </div>
    </div>
  );
}
```

**Step 2: Verify no TypeScript errors**

Run: `npx tsc --noEmit --pretty 2>&1 | head -20`

---

### Task 5: Create SEO Modal Component

**Files:**
- Create: `src/content/components/Seo/SeoModal.tsx`

**Step 1: Create the modal wrapper**

The modal follows the HeatmapModal pattern: full-screen overlay with header and body. Shows card grid or detail view based on `activeView`.

```tsx
import { useEffect } from 'react';
import { X, CaretLeft, MagnifyingGlass } from '@phosphor-icons/react';
import { useSeoStore } from '../../stores/seoStore';
import SeoCardGrid from './SeoCardGrid';
import MetaPanel from './MetaPanel';

export default function SeoModal() {
  const modalOpen = useSeoStore((s) => s.modalOpen);
  const activeView = useSeoStore((s) => s.activeView);
  const closeModal = useSeoStore((s) => s.closeModal);
  const setActiveView = useSeoStore((s) => s.setActiveView);

  // Close on Escape
  useEffect(() => {
    if (!modalOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (activeView !== 'grid') {
          setActiveView('grid');
        } else {
          closeModal();
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [modalOpen, activeView, closeModal, setActiveView]);

  if (!modalOpen) return null;

  const viewTitles: Record<string, string> = {
    grid: 'SEO',
    meta: 'Meta',
    links: 'Links',
    headers: 'Headers',
    html: 'HTML Semantic Elements',
  };

  return (
    <div className="seo-modal-overlay">
      <div className="seo-modal">
        {/* Header */}
        <div className="seo-modal-header">
          <div className="seo-modal-header-left">
            {activeView !== 'grid' && (
              <button
                className="tool-btn"
                title="Back (Esc)"
                onClick={() => setActiveView('grid')}
              >
                <CaretLeft weight="bold" size={16} />
              </button>
            )}
            <MagnifyingGlass weight="bold" size={16} className="seo-modal-icon" />
            <span className="seo-modal-title">{viewTitles[activeView]}</span>
          </div>
          <div className="seo-modal-header-right">
            <button className="tool-btn" title="Close (Esc)" onClick={closeModal}>
              <X weight="fill" size={16} />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="seo-modal-body">
          {activeView === 'grid' && <SeoCardGrid />}
          {activeView === 'meta' && <MetaPanel />}
        </div>
      </div>
    </div>
  );
}
```

**Step 2: Verify no TypeScript errors**

Run: `npx tsc --noEmit --pretty 2>&1 | head -20`

---

### Task 6: Wire SEO into Existing Components

**Files:**
- Modify: `src/content/stores/overlayStore.ts` (line 4 - Workspace type)
- Modify: `src/content/components/Launcher/Launcher.tsx` (add 5th option)
- Modify: `src/content/components/Topbar/ToolSwitcher.tsx` (add SEO option)
- Modify: `src/content/components/Topbar/Topbar.tsx` (add SEO workspace topbar)
- Modify: `src/content/App.tsx` (mount SeoModal)

**Step 1: Update overlayStore Workspace type**

In `src/content/stores/overlayStore.ts`, change line 4:

```typescript
// FROM:
type Workspace = 'inspect' | 'color' | 'heatmap';

// TO:
type Workspace = 'inspect' | 'color' | 'heatmap' | 'seo';
```

**Step 2: Add SEO to Launcher**

In `src/content/components/Launcher/Launcher.tsx`:

Add import at top:
```typescript
import { Crosshair, Eyedropper, Camera, Fire, MagnifyingGlass } from '@phosphor-icons/react';
import { useSeoStore } from '../../stores/seoStore';
```

Add launch function after `launchHeatmap`:
```typescript
const launchSeo = () => {
  setLauncherVisible(false);
  setActiveWorkspace('seo');
  openSeoModal();
};
```

Add store hook inside component:
```typescript
const openSeoModal = useSeoStore((s) => s.openModal);
```

Add 5th button after the Heatmap button (before closing `</div>` of `launcher-options`):
```tsx
<button className="launcher-option" onClick={launchSeo}>
  <MagnifyingGlass weight="fill" size={24} className="launcher-option-icon" />
  <div className="launcher-option-text">
    <span className="launcher-option-label">SEO</span>
    <span className="launcher-option-desc">Analyze meta tags, links, and structure</span>
  </div>
  <kbd className="launcher-option-key">S</kbd>
</button>
```

**Step 3: Add SEO to ToolSwitcher**

In `src/content/components/Topbar/ToolSwitcher.tsx`:

Add imports:
```typescript
import { MagnifyingGlass } from '@phosphor-icons/react';
import { useSeoStore } from '../../stores/seoStore';
```

Add to `options` array:
```typescript
{
  workspace: 'seo' as const,
  icon: MagnifyingGlass,
  label: 'SEO',
  key: 'S',
},
```

Update `handleOption` type to include `'seo'`:
```typescript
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
```

Add store hook:
```typescript
const openSeoModal = useSeoStore((s) => s.openModal);
```

**Step 4: Add SEO workspace to Topbar**

In `src/content/components/Topbar/Topbar.tsx`, add after the color workspace block:
```tsx
{activeWorkspace === 'seo' && (
  <div className="workspace-seo-topbar">
    <span className="seo-topbar-label">SEO Analysis</span>
  </div>
)}
```

Add CSS class for the label:
```css
.workspace-seo-topbar {
  display: flex;
  align-items: center;
  gap: 4px;
}

.seo-topbar-label {
  font-size: 12px;
  font-weight: 500;
  color: var(--text-secondary);
}
```

**Step 5: Mount SeoModal in App.tsx**

In `src/content/App.tsx`, add import:
```typescript
import SeoModal from './components/Seo/SeoModal';
```

Add `<SeoModal />` after `<HeatmapModal />`:
```tsx
<HeatmapModal />
<SeoModal />
```

**Step 6: Verify no TypeScript errors**

Run: `npx tsc --noEmit --pretty 2>&1 | head -20`
Expected: Clean compilation

---

### Task 7: Add CSS Styles

**Files:**
- Modify: `src/content/App.css` (append SEO styles at end of file)

**Step 1: Add SEO modal styles**

Append to end of `src/content/App.css`:

```css
/* =============================================================================
   SEO Modal System
   ============================================================================= */

/* Modal overlay */
.seo-modal-overlay {
  position: fixed;
  inset: 0;
  z-index: 9999;
  background: rgba(0, 0, 0, 0.85);
  display: flex;
  align-items: center;
  justify-content: center;
  animation: seo-modal-fade-in 0.2s ease;
  pointer-events: auto;
}

@keyframes seo-modal-fade-in {
  from { opacity: 0; }
  to { opacity: 1; }
}

.seo-modal {
  display: flex;
  flex-direction: column;
  width: 580px;
  max-height: 85vh;
  background: var(--bg-primary);
  border-radius: 12px;
  border: 1px solid var(--border);
  overflow: hidden;
}

/* Modal header */
.seo-modal-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  height: 44px;
  min-height: 44px;
  padding: 0 12px;
  background: var(--bg-secondary);
  border-bottom: 1px solid var(--border);
}

.seo-modal-header-left {
  display: flex;
  align-items: center;
  gap: 8px;
}

.seo-modal-icon {
  color: var(--text-muted);
}

.seo-modal-title {
  font-size: 13px;
  font-weight: 600;
  color: var(--text-primary);
  letter-spacing: 0.3px;
}

.seo-modal-header-right {
  display: flex;
  align-items: center;
}

/* Modal body */
.seo-modal-body {
  flex: 1;
  overflow-y: auto;
  padding: 16px;
}

/* =============================================================================
   SEO Card Grid
   ============================================================================= */

.seo-card-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 12px;
}

.seo-card {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 12px;
  padding: 28px 16px;
  background: var(--bg-secondary);
  border: 1px solid var(--border);
  border-radius: 10px;
  cursor: pointer;
  transition: all 0.15s;
  font-family: var(--ff-sans);
  color: var(--text-secondary);
}

.seo-card:hover:not(.disabled) {
  border-color: var(--accent);
  background: var(--bg-hover);
  color: var(--text-primary);
}

.seo-card.disabled {
  opacity: 0.4;
  cursor: not-allowed;
}

.seo-card-icon {
  color: var(--text-muted);
}

.seo-card:hover:not(.disabled) .seo-card-icon {
  color: var(--text-primary);
}

.seo-card-label {
  font-size: 13px;
  font-weight: 500;
  text-align: center;
  white-space: pre-line;
  line-height: 1.3;
}

/* =============================================================================
   SEO Meta Panel
   ============================================================================= */

.seo-meta-panel {
  display: flex;
  flex-direction: column;
  gap: 20px;
}

.seo-meta-section {
  display: flex;
  flex-direction: column;
  gap: 0;
}

.seo-meta-section-header {
  font-size: 10px;
  font-weight: 600;
  color: var(--text-muted);
  text-transform: uppercase;
  letter-spacing: 0.5px;
  margin-bottom: 8px;
  padding-bottom: 4px;
  border-bottom: 1px solid var(--border);
}

.seo-meta-row {
  display: flex;
  flex-direction: column;
  gap: 2px;
  padding: 8px 0;
  border-bottom: 1px solid var(--border);
}

.seo-meta-row:last-child {
  border-bottom: none;
}

.seo-meta-label {
  font-size: 11px;
  font-weight: 600;
  color: var(--text-secondary);
  display: flex;
  align-items: center;
  gap: 8px;
}

.seo-meta-count {
  font-size: 10px;
  font-weight: 500;
  color: var(--text-muted);
  background: var(--bg-tertiary);
  border-radius: 3px;
  padding: 1px 5px;
}

.seo-meta-count.over {
  color: var(--error);
  background: rgba(248, 113, 113, 0.1);
}

.seo-meta-value {
  font-size: 12px;
  color: var(--text-primary);
  word-break: break-all;
  line-height: 1.5;
}

.seo-meta-value.missing {
  color: var(--text-muted);
  font-style: italic;
}

/* SEO Topbar */
.workspace-seo-topbar {
  display: flex;
  align-items: center;
  gap: 4px;
}

.seo-topbar-label {
  font-size: 12px;
  font-weight: 500;
  color: var(--text-secondary);
}
```

**Step 2: Verify build compiles**

Run: `npx tsc --noEmit --pretty 2>&1 | head -20`
Expected: Clean compilation

---

### Task 8: Final Verification

**Step 1: Full TypeScript check**

Run: `npx tsc --noEmit --pretty`
Expected: No errors

**Step 2: Build check**

Run: `npm run build 2>&1 | tail -20`
Expected: Build succeeds

**Step 3: Manual testing checklist**

- [ ] Load extension in Chrome
- [ ] Open overlay (click extension icon)
- [ ] See 5th "SEO" option in Launcher
- [ ] Click SEO -> Modal opens with 4-card grid
- [ ] Click "Meta" card -> Drills into Meta detail view
- [ ] Meta data is populated from current page
- [ ] Title shows character count (e.g. "28 / 60")
- [ ] Description shows character count (e.g. "150 / 160")
- [ ] Missing fields show "Can't find X" in muted italic
- [ ] Back arrow returns to card grid
- [ ] Escape from detail view returns to grid
- [ ] Escape from grid closes modal
- [ ] SEO appears in ToolSwitcher dropdown
- [ ] Links/Headers/HTML cards are disabled (grayed out)
