#!/usr/bin/env node
import { execSync, spawn } from 'child_process';
import { cpSync, rmSync, mkdirSync, readFileSync, writeFileSync, existsSync } from 'fs';
import { resolve, dirname } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(__dirname, '..');
const DIST = resolve(ROOT, 'dist');

// Parse CLI args
const args = process.argv.slice(2);
const target = args.find((a) => a.startsWith('--target='))?.split('=')[1] || 'firefox';
const watch = args.includes('--watch');

if (!['chrome', 'firefox'].includes(target)) {
  console.error(`Invalid target: ${target}. Use --target=chrome or --target=firefox`);
  process.exit(1);
}

console.log(`\n🔧 Building for ${target}${watch ? ' (watch mode)' : ''}...\n`);

// Step 1: Clean dist/
if (existsSync(DIST)) {
  rmSync(DIST, { recursive: true, force: true });
}
mkdirSync(DIST, { recursive: true });

// Step 2: Copy public/ → dist/
const PUBLIC = resolve(ROOT, 'public');
if (existsSync(PUBLIC)) {
  cpSync(PUBLIC, DIST, { recursive: true });
}

// Step 3: Generate manifest.json for target browser
generateManifest(target);

// Step 4: Run Vite builds
if (watch) {
  runWatchMode(target);
} else {
  runSingleBuild();
}

function generateManifest(browser) {
  const src = JSON.parse(readFileSync(resolve(ROOT, 'manifest.json'), 'utf-8'));

  // Build dist manifest — paths are relative to dist/
  const manifest = {
    manifest_version: src.manifest_version,
    name: src.name,
    version: src.version,
    description: src.description,
    icons: {
      '16': 'icons/icon-16.png',
      '32': 'icons/icon-32.png',
      '48': 'icons/icon-48.png',
      '96': 'icons/icon-96.png',
    },
    permissions: src.permissions,
    host_permissions: src.host_permissions,
    action: {
      default_title: src.action.default_title,
      default_icon: {
        '16': 'icons/icon-16.png',
        '32': 'icons/icon-32.png',
        '48': 'icons/icon-48.png',
      },
    },
    content_scripts: [
      {
        matches: ['<all_urls>'],
        js: ['content.js'],
        css: ['content.css'],
      },
    ],
    commands: src.commands,
    web_accessible_resources: [
      {
        resources: ['icons/*', 'fonts/*'],
        matches: ['<all_urls>'],
      },
    ],
  };

  // Browser-specific background config
  if (browser === 'chrome') {
    manifest.background = {
      service_worker: 'background.js',
      type: 'module',
    };
  } else {
    // Firefox MV3 uses scripts array
    manifest.background = {
      scripts: ['background.js'],
    };
    manifest.browser_specific_settings = {
      gecko: {
        id: 'fableforce-explorer@fableforce.dev',
        strict_min_version: '109.0',
      },
    };
  }

  writeFileSync(resolve(DIST, 'manifest.json'), JSON.stringify(manifest, null, 2));
  console.log(`✅ manifest.json generated (${browser})`);
}

function runSingleBuild() {
  console.log('\n📦 Building content script...');
  execSync('npx vite build --config vite.config.content.ts', {
    cwd: ROOT,
    stdio: 'inherit',
    env: { ...process.env, NODE_ENV: 'production' },
  });

  console.log('\n📦 Building background script...');
  execSync('npx vite build --config vite.config.background.ts', {
    cwd: ROOT,
    stdio: 'inherit',
    env: { ...process.env, NODE_ENV: 'production' },
  });

  console.log('\n✅ Build complete! Output in dist/');
}

function runWatchMode(browser) {
  const env = { ...process.env, NODE_ENV: 'development' };

  // Initial build first so dist/ has files before web-ext starts
  console.log('\n📦 Initial content script build...');
  execSync('npx vite build --config vite.config.content.ts', {
    cwd: ROOT,
    stdio: 'inherit',
    env,
  });

  console.log('\n📦 Initial background script build...');
  execSync('npx vite build --config vite.config.background.ts', {
    cwd: ROOT,
    stdio: 'inherit',
    env,
  });

  console.log('\n👀 Starting watch mode...\n');

  // Start Vite watch for content script
  const contentWatch = spawn(
    'npx',
    ['vite', 'build', '--config', 'vite.config.content.ts', '--watch'],
    { cwd: ROOT, stdio: 'pipe', env, shell: true }
  );

  contentWatch.stdout.on('data', (data) => {
    const msg = data.toString().trim();
    if (msg) console.log(`[content] ${msg}`);
  });
  contentWatch.stderr.on('data', (data) => {
    const msg = data.toString().trim();
    if (msg) console.error(`[content] ${msg}`);
  });

  // Start Vite watch for background script
  const bgWatch = spawn(
    'npx',
    ['vite', 'build', '--config', 'vite.config.background.ts', '--watch'],
    { cwd: ROOT, stdio: 'pipe', env, shell: true }
  );

  bgWatch.stdout.on('data', (data) => {
    const msg = data.toString().trim();
    if (msg) console.log(`[background] ${msg}`);
  });
  bgWatch.stderr.on('data', (data) => {
    const msg = data.toString().trim();
    if (msg) console.error(`[background] ${msg}`);
  });

  // Start web-ext
  const webExtTarget = browser === 'chrome' ? 'chromium' : 'firefox-desktop';
  const webExtArgs = [
    'web-ext', 'run',
    '--source-dir', DIST,
    '--target', webExtTarget,
    '--watch-file', resolve(DIST, 'content.js'),
    '--watch-file', resolve(DIST, 'content.css'),
    '--watch-file', resolve(DIST, 'background.js'),
    '--start-url', 'https://www.google.com/search?q=cute+cats',
  ];

  const webExt = spawn('npx', webExtArgs, {
    cwd: ROOT,
    stdio: 'pipe',
    env,
    shell: true,
  });

  webExt.stdout.on('data', (data) => {
    const msg = data.toString().trim();
    if (msg) console.log(`[web-ext] ${msg}`);
  });
  webExt.stderr.on('data', (data) => {
    const msg = data.toString().trim();
    if (msg) console.log(`[web-ext] ${msg}`);
  });

  // Graceful shutdown
  const cleanup = () => {
    console.log('\n🛑 Shutting down...');
    contentWatch.kill();
    bgWatch.kill();
    webExt.kill();
    process.exit(0);
  };

  process.on('SIGINT', cleanup);
  process.on('SIGTERM', cleanup);
}
