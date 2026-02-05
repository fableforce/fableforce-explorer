# WXT to CRXJS Migration Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Replace WXT framework with CRXJS Vite Plugin to eliminate Shadow DOM, get true content script HMR, and live CSS updates.

**Architecture:** Standard Vite + CRXJS plugin. Content script mounts React directly into a page `<div>` (no Shadow DOM). CSS isolation via namespaced `.fableforce-container` selectors. Background script uses standard Chrome APIs. Manifest is a plain `manifest.json` file.

**Tech Stack:** Vite, @crxjs/vite-plugin, @vitejs/plugin-react, React 19, Zustand, TypeScript

---

## Task 1: Install CRXJS and remove WXT

**Files:**
- Modify: `package.json`
- Delete: `wxt.config.ts`
- Delete: `.wxt/` (generated WXT types directory)

**Step 1: Uninstall WXT packages**

Run:
```bash
npm uninstall wxt @wxt-dev/module-react
```

**Step 2: Install CRXJS + Vite React plugin**

Run:
```bash
npm install -D @crxjs/vite-plugin@latest @vitejs/plugin-react vite
```

**Step 3: Delete WXT config**

Delete `wxt.config.ts` and the `.wxt/` directory.

**Step 4: Verify package.json**

Ensure `devDependencies` now has:
```json
{
  "@crxjs/vite-plugin": "^2.x",
  "@vitejs/plugin-react": "^4.x",
  "vite": "^6.x",
  "typescript": "^5.9.3",
  "@types/react": "^19.2.7",
  "@types/react-dom": "^19.2.3"
}
```

And `dependencies` still has:
```json
{
  "@phosphor-icons/react": "^2.1.10",
  "html2canvas": "^1.4.1",
  "react": "^19.2.3",
  "react-dom": "^19.2.3",
  "zustand": "^5.0.11"
}
```

---

## Task 2: Create manifest.json

**Files:**
- Create: `manifest.json`

**Step 1: Create standard MV3 manifest**

Create `manifest.json` at project root:

```json
{
  "manifest_version": 3,
  "name": "Fableforce Explorer",
  "version": "0.2.0",
  "description": "Overlay inspector that extracts DOM data for AI coding agents.",
  "icons": {
    "16": "public/icons/icon-16.png",
    "32": "public/icons/icon-32.png",
    "48": "public/icons/icon-48.png",
    "96": "public/icons/icon-96.png"
  },
  "permissions": ["activeTab", "storage", "tabs", "clipboardWrite", "downloads"],
  "host_permissions": ["<all_urls>"],
  "background": {
    "service_worker": "src/background.ts",
    "type": "module"
  },
  "action": {
    "default_title": "Toggle Fableforce Explorer",
    "default_icon": {
      "16": "public/icons/icon-16.png",
      "32": "public/icons/icon-32.png",
      "48": "public/icons/icon-48.png"
    }
  },
  "content_scripts": [
    {
      "matches": ["<all_urls>"],
      "js": ["src/content/index.tsx"],
      "css": ["src/content/App.css"]
    }
  ],
  "commands": {
    "toggle-overlay": {
      "suggested_key": { "default": "Alt+Shift+F" },
      "description": "Toggle Fableforce overlay"
    }
  },
  "web_accessible_resources": [
    {
      "resources": ["public/icons/*", "public/fonts/*"],
      "matches": ["<all_urls>"]
    }
  ]
}
```

---

## Task 3: Create vite.config.ts

**Files:**
- Create: `vite.config.ts`

**Step 1: Create Vite config with CRXJS**

```typescript
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { crx } from '@crxjs/vite-plugin';
import manifest from './manifest.json';

export default defineConfig({
  plugins: [
    react(),
    crx({ manifest }),
  ],
});
```

---

## Task 4: Restructure project directories

**Overview:** Move from WXT's `entrypoints/` convention to standard `src/` layout.

```
BEFORE (WXT):                      AFTER (CRXJS):
entrypoints/                       src/
  background.ts                      background.ts
  content/                           content/
    index.tsx                          index.tsx
    App.tsx                            App.tsx
    App.css                            App.css
    components/                        components/
    hooks/                             hooks/
    stores/                            stores/
    utils/                             utils/
```

**Step 1: Rename entrypoints/ to src/**

Move the entire `entrypoints/` folder to `src/`.

**Step 2: Verify structure**

```
src/
  background.ts
  content/
    index.tsx
    App.tsx
    App.css
    components/  (unchanged)
    hooks/       (unchanged)
    stores/      (unchanged)
    utils/       (unchanged)
```

All internal relative imports within `content/` remain valid since the subfolder structure is identical.

---

## Task 5: Rewrite background.ts (remove WXT APIs)

**Files:**
- Modify: `src/background.ts`

**Step 1: Replace WXT globals with Chrome APIs**

WXT provides auto-imported `defineBackground()`, `browser.*` globals. CRXJS uses standard `chrome.*` APIs.

Replace the entire file:

```typescript
console.log('[Fableforce Background] Background script loaded');

const sendToggleWithScreenshot = async () => {
  const tabs = await chrome.tabs.query({ active: true, currentWindow: true });
  if (!tabs.length || !tabs[0].id) return;

  const tabId = tabs[0].id;
  const windowId = tabs[0].windowId;

  let screenshot: string | null = null;
  try {
    screenshot = await chrome.tabs.captureVisibleTab(windowId!, { format: 'png' });
  } catch (err) {
    console.log('[Fableforce Background] Could not capture on toggle:', (err as Error).message);
  }

  try {
    await chrome.tabs.sendMessage(tabId, {
      type: 'FF_TOOL_TOGGLE',
      screenshot,
    });
  } catch {
    // Content script not available on this tab
  }
};

chrome.action.onClicked.addListener(() => {
  void sendToggleWithScreenshot();
});

chrome.commands.onCommand.addListener((command) => {
  if (command === 'toggle-overlay') {
    void sendToggleWithScreenshot();
  }
});

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.type === 'DOWNLOAD_IMAGE') {
    chrome.downloads.download({
      url: message.dataUrl,
      filename: message.filename,
      saveAs: false,
    }).then((downloadId) => {
      sendResponse({ success: true, downloadId });
    }).catch((err) => {
      sendResponse({ error: (err as Error).message });
    });
    return true;
  }

  if (message.type === 'CAPTURE_VISIBLE_TAB') {
    const windowId = sender?.tab?.windowId;

    chrome.tabs.captureVisibleTab(windowId!, { format: 'png' })
      .then((dataUrl) => sendResponse({ success: true, dataUrl }))
      .catch((err) => sendResponse({ error: (err as Error).message }));

    return true;
  }
});
```

**Key changes:**
- Remove `defineBackground()` wrapper — CRXJS runs the file directly as service worker
- Replace all `browser.*` → `chrome.*` (MV3 standard)
- Remove `browserAction` fallback (MV3 only now, no Firefox MV2)

---

## Task 6: Rewrite content/index.tsx (remove WXT APIs, no Shadow DOM)

**Files:**
- Modify: `src/content/index.tsx`

**Step 1: Replace entire content script entry point**

Remove WXT's `defineContentScript()`, `createShadowRootUi()`, Shadow DOM prod mount, and the dev/prod split. Replace with direct DOM mount:

```typescript
import './App.css';
import { createRoot } from 'react-dom/client';
import App from './App';
import { useOverlayStore } from './stores/overlayStore';

// Mount React app directly to page DOM
const host = document.createElement('div');
host.id = 'fableforce-host';
host.style.cssText =
  'position:fixed;inset:0;width:100vw;height:100vh;z-index:2147483647;pointer-events:none;display:block;';
document.body.appendChild(host);

const appRoot = document.createElement('div');
appRoot.id = 'fableforce-root';
appRoot.style.cssText = 'width:100%;height:100%;';
host.appendChild(appRoot);

// Inject custom fonts
injectGlobalFonts();

// Mount React
const root = createRoot(appRoot);
root.render(<App />);

// Show overlay on first load (dev convenience)
if (import.meta.env.DEV) {
  useOverlayStore.getState().showOverlay();
}

// Listen for toggle message from background script
chrome.runtime.onMessage.addListener((message) => {
  if (message.type === 'FF_TOOL_TOGGLE') {
    useOverlayStore.getState().toggleOverlay();
  }
});

// HMR support
if (import.meta.hot) {
  import.meta.hot.accept();
}

function injectGlobalFonts() {
  if (document.getElementById('fableforce-fonts')) return;

  const fontBase = chrome.runtime.getURL('public/fonts');
  const style = document.createElement('style');
  style.id = 'fableforce-fonts';
  style.textContent = buildFontFaceCSS(fontBase);
  document.head.appendChild(style);
}

function buildFontFaceCSS(base: string): string {
  const faces = [
    // Basier Circle
    { family: 'Basier Circle', file: 'basiercircle-regular-webfont.woff2', weight: 400, style: 'normal' },
    { family: 'Basier Circle', file: 'basiercircle-regularitalic-webfont.woff2', weight: 400, style: 'italic' },
    { family: 'Basier Circle', file: 'basiercircle-medium-webfont.woff2', weight: 500, style: 'normal' },
    { family: 'Basier Circle', file: 'basiercircle-mediumitalic-webfont.woff2', weight: 500, style: 'italic' },
    { family: 'Basier Circle', file: 'basiercircle-semibold-webfont.woff2', weight: 600, style: 'normal' },
    { family: 'Basier Circle', file: 'basiercircle-semibolditalic-webfont.woff2', weight: 600, style: 'italic' },
    { family: 'Basier Circle', file: 'basiercircle-bold-webfont.woff2', weight: 700, style: 'normal' },
    { family: 'Basier Circle', file: 'basiercircle-bolditalic-webfont.woff2', weight: 700, style: 'italic' },
    // Novela
    { family: 'Novela', file: 'novela-regular-webfont.woff2', weight: 400, style: 'normal' },
    { family: 'Novela', file: 'novela-regularitalic-webfont.woff2', weight: 400, style: 'italic' },
    { family: 'Novela', file: 'novela-semibold-webfont.woff2', weight: 600, style: 'normal' },
    { family: 'Novela', file: 'novela-semibolditalic-webfont.woff2', weight: 600, style: 'italic' },
    { family: 'Novela', file: 'novela-bold-webfont.woff2', weight: 700, style: 'normal' },
    { family: 'Novela', file: 'novela-bolditalic-webfont.woff2', weight: 700, style: 'italic' },
    { family: 'Novela', file: 'novela-black-webfont.woff2', weight: 900, style: 'normal' },
    { family: 'Novela', file: 'novela-blackitalic-webfont.woff2', weight: 900, style: 'italic' },
  ];

  return faces
    .map(
      (f) => `@font-face {
  font-family: '${f.family}';
  src: url('${base}/${f.file}') format('woff2');
  font-weight: ${f.weight};
  font-style: ${f.style};
  font-display: swap;
}`
    )
    .join('\n');
}
```

**Key changes:**
- No `defineContentScript()` — CRXJS handles registration via manifest.json
- No Shadow DOM — mount directly to page as `<div id="fableforce-host">`
- No dev/prod split — same mount path for both (HMR works natively)
- `browser.*` → `chrome.*`
- `browser.runtime.getURL()` → `chrome.runtime.getURL()`
- Added `import.meta.hot.accept()` for CRXJS HMR

---

## Task 7: Update CSS — replace :host with #fableforce-host

**Files:**
- Modify: `src/content/App.css`

**Step 1: Replace Shadow DOM `:host` selector**

Find:
```css
:host {
  position: fixed !important;
  inset: 0 !important;
  width: 100vw !important;
  height: 100vh !important;
  z-index: 2147483647 !important;
  pointer-events: none !important;
  display: block !important;
}
```

Replace with:
```css
#fableforce-host {
  position: fixed !important;
  inset: 0 !important;
  width: 100vw !important;
  height: 100vh !important;
  z-index: 2147483647 !important;
  pointer-events: none !important;
  display: block !important;
}
```

**Step 2: Remove shadow DOM html/body reset**

Delete:
```css
/* Inner shadow DOM html/body must fill the host */
html, body {
  width: 100% !important;
  height: 100% !important;
  margin: 0 !important;
  padding: 0 !important;
}
```

**Step 3: Scope the global reset**

The `* { box-sizing: border-box; font-family: var(--ff-sans); }` rule would bleed into the host page without Shadow DOM. Scope it:

Find:
```css
* {
  box-sizing: border-box;
  font-family: var(--ff-sans);
}
```

Replace with:
```css
#fableforce-host *,
#fableforce-host *::before,
#fableforce-host *::after {
  box-sizing: border-box;
  font-family: var(--ff-sans);
}
```

**Step 4: Update header comment**

Replace:
```css
/* =============================================================================
   Fableforce Explorer v2 — WXT + React
   ============================================================================= */
```

With:
```css
/* =============================================================================
   Fableforce Explorer v2 — CRXJS + React
   ============================================================================= */
```

---

## Task 8: Update domHelpers.ts — replace Shadow DOM check

**Files:**
- Modify: `src/content/utils/domHelpers.ts`

**Step 1: Replace isOverlayElement()**

The current implementation checks for `FABLEFORCE-OVERLAY` tag name (WXT's shadow root custom element). Replace with `#fableforce-host` check:

```typescript
/**
 * Checks whether an element belongs to the FableForce overlay.
 * Walks up the DOM tree checking for our host container.
 */
export function isOverlayElement(el: EventTarget | null): boolean {
  if (!el || !(el instanceof HTMLElement)) return true;
  let node: HTMLElement | null = el;
  while (node) {
    if (node.id === 'fableforce-host') return true;
    node = node.parentElement;
  }
  return false;
}
```

**Key change:** Check for `id === 'fableforce-host'` instead of `tagName === 'FABLEFORCE-OVERLAY'`. Also simplified — no need to cross shadow boundaries since there are none.

---

## Task 9: Update tsconfig.json

**Files:**
- Modify: `tsconfig.json`

**Step 1: Replace WXT-extended tsconfig**

The current config extends `.wxt/tsconfig.json` which no longer exists. Replace:

```json
{
  "compilerOptions": {
    "target": "ES2020",
    "module": "ESNext",
    "moduleResolution": "bundler",
    "lib": ["ES2020", "DOM", "DOM.Iterable"],
    "jsx": "react-jsx",
    "strict": true,
    "esModuleInterop": true,
    "skipLibCheck": true,
    "forceConsistentCasingInFileNames": true,
    "resolveJsonModule": true,
    "isolatedModules": true,
    "allowImportingTsExtensions": true,
    "noEmit": true
  },
  "include": ["src/**/*"],
  "exclude": ["node_modules", "dist"]
}
```

---

## Task 10: Update package.json scripts

**Files:**
- Modify: `package.json`

**Step 1: Replace WXT scripts with Vite scripts**

```json
{
  "scripts": {
    "dev": "vite",
    "build": "vite build",
    "compile": "tsc --noEmit"
  }
}
```

Remove the WXT-specific scripts: `dev:firefox`, `build:firefox`, `zip`, `zip:firefox`, `postinstall`.

---

## Task 11: Search all files for remaining WXT/browser.* references

**Files:**
- Scan: All `.ts` and `.tsx` files in `src/`

**Step 1: Grep for `browser.` API calls**

Run:
```bash
grep -rn "browser\." src/ --include="*.ts" --include="*.tsx"
```

Any remaining `browser.*` calls must be replaced with `chrome.*`. The primary files are already handled (background.ts, content/index.tsx), but check components like Launcher.tsx (which may call `browser.runtime.sendMessage` for captures).

**Step 2: Grep for WXT imports**

Run:
```bash
grep -rn "from 'wxt" src/ --include="*.ts" --include="*.tsx"
grep -rn "defineContentScript\|defineBackground\|createShadowRootUi" src/ --include="*.ts" --include="*.tsx"
```

Remove or replace any remaining WXT-specific imports.

**Step 3: Fix each found reference**

Replace `browser.*` → `chrome.*` in all component files.

---

## Task 12: Add Chrome types

**Files:**
- Modify: `package.json` (devDependencies)
- Modify: `tsconfig.json` (if needed)

**Step 1: Install Chrome extension types**

WXT provided its own `browser.*` type definitions. With CRXJS we use `chrome.*` which needs types:

Run:
```bash
npm install -D @types/chrome
```

The `chrome.*` namespace will be globally available after this.

---

## Task 13: Clean up and verify build

**Step 1: Delete WXT artifacts**

- Delete `.wxt/` directory (WXT generated types)
- Delete `wxt.config.ts` (already done in Task 1)
- Delete `web-ext.config.ts` if present

**Step 2: Run TypeScript check**

Run: `npx tsc --noEmit`

Fix any remaining type errors. Expected issues:
- Missing `browser` types (should be `chrome` now)
- Missing WXT auto-imports

**Step 3: Run dev server**

Run: `npm run dev`

Expected: Vite starts, CRXJS generates extension in `dist/` directory. Load unpacked extension from `dist/` in Chrome.

**Step 4: Verify HMR**

1. Load extension in Chrome (chrome://extensions → Load unpacked → select `dist/`)
2. Navigate to any page
3. Click extension icon to toggle overlay
4. Edit a CSS value in `src/content/App.css` → should update LIVE without restart
5. Edit a React component → should update LIVE via Fast Refresh

---

## Summary of changes

| File | Action |
|------|--------|
| `wxt.config.ts` | DELETE |
| `.wxt/` | DELETE |
| `manifest.json` | CREATE (new MV3 manifest) |
| `vite.config.ts` | CREATE (Vite + CRXJS config) |
| `entrypoints/` → `src/` | RENAME directory |
| `src/background.ts` | REWRITE (remove WXT wrapper, browser→chrome) |
| `src/content/index.tsx` | REWRITE (no Shadow DOM, direct mount, browser→chrome) |
| `src/content/App.css` | EDIT (:host→#fableforce-host, scope reset) |
| `src/content/utils/domHelpers.ts` | EDIT (overlay check uses ID not tag) |
| `tsconfig.json` | REWRITE (standalone, no WXT extend) |
| `package.json` | EDIT (scripts, deps) |
| All components with `browser.*` | EDIT (→ `chrome.*`) |
