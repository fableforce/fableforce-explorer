import './App.css';
import { createRoot } from 'react-dom/client';
import App from './App';
import { useOverlayStore } from './stores/overlayStore';

// Remove stale instance from previous extension reload
document.getElementById('fableforce-host')?.remove();
document.getElementById('fableforce-fonts')?.remove();
document.getElementById('fableforce-page-insets')?.remove();
document.documentElement.classList.remove('ff-workspace-active');

// Mount React app directly to page DOM (styles in App.css via #fableforce-host / #fableforce-root)
const host = document.createElement('div');
host.id = 'fableforce-host';
document.body.appendChild(host);

const appRoot = document.createElement('div');
appRoot.id = 'fableforce-root';
host.appendChild(appRoot);

// Inject custom fonts + page inset styles
injectGlobalFonts();
injectPageInsetStyles();

// Mount React
const root = createRoot(appRoot);
root.render(<App />);

// Dev: auto-open overlay on load (shows launcher)
if (process.env.NODE_ENV === 'development') {
  useOverlayStore.getState().showOverlay();
}

// Listen for toggle message from background script
chrome.runtime.onMessage.addListener((message) => {
  if (message.type === 'FF_TOOL_TOGGLE') {
    useOverlayStore.getState().toggleOverlay();
  }
});

function injectGlobalFonts() {
  if (document.getElementById('fableforce-fonts')) return;

  const fontBase = chrome.runtime.getURL('fonts');
  const style = document.createElement('style');
  style.id = 'fableforce-fonts';
  style.textContent = buildFontFaceCSS(fontBase);
  document.head.appendChild(style);
}

function injectPageInsetStyles() {
  if (document.getElementById('fableforce-page-insets')) return;
  const style = document.createElement('style');
  style.id = 'fableforce-page-insets';
  style.textContent = `html.ff-workspace-active {
  margin-top: var(--ff-top) !important;
  margin-left: var(--ff-left) !important;
  margin-right: var(--ff-right) !important;
}`;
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
