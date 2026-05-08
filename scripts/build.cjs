'use strict'

const esbuild = require('esbuild')
const fs = require('fs')
const path = require('path')

const ROOT = path.join(__dirname, '..')
const DIST = path.join(ROOT, 'dist')

// ─── Clean dist ───────────────────────────────────────────────────────────────
if (fs.existsSync(DIST)) fs.rmSync(DIST, { recursive: true })
fs.mkdirSync(DIST, { recursive: true })

// ─── Shared esbuild options ───────────────────────────────────────────────────
const shared = {
  bundle: true,
  platform: 'browser',
  target: ['chrome112'],
  minify: false,
}

async function build() {
  // Background service worker (ES module)
  await esbuild.build({
    ...shared,
    entryPoints: [path.join(ROOT, 'src/background/index.ts')],
    outfile: path.join(DIST, 'background.js'),
    format: 'esm',
  })
  console.log('  background.js built')

  // Content script (IIFE — no ES module support needed)
  await esbuild.build({
    ...shared,
    entryPoints: [path.join(ROOT, 'src/content/index.ts')],
    outfile: path.join(DIST, 'content.js'),
    format: 'iife',
  })
  console.log('  content.js built')

  // Popup JS
  await esbuild.build({
    ...shared,
    entryPoints: [path.join(ROOT, 'src/popup/index.ts')],
    outfile: path.join(DIST, 'popup.js'),
    format: 'iife',
  })
  console.log('  popup.js built')

  // Popup CSS
  await esbuild.build({
    entryPoints: [path.join(ROOT, 'src/popup/style.css')],
    outfile: path.join(DIST, 'popup.css'),
    bundle: true,
  })
  console.log('  popup.css built')

  // ─── Copy popup HTML ─────────────────────────────────────────────────────
  fs.copyFileSync(
    path.join(ROOT, 'src/popup/index.html'),
    path.join(DIST, 'popup.html')
  )
  console.log('  popup.html copied')

  // ─── Copy icons ───────────────────────────────────────────────────────────
  const iconsDir = path.join(DIST, 'icons')
  fs.mkdirSync(iconsDir, { recursive: true })
  for (const f of fs.readdirSync(path.join(ROOT, 'public/icons'))) {
    fs.copyFileSync(
      path.join(ROOT, 'public/icons', f),
      path.join(iconsDir, f)
    )
  }
  console.log('  icons copied')

  // ─── Copy cat GIFs ────────────────────────────────────────────────────────
  const catsDir = path.join(DIST, 'cats')
  fs.mkdirSync(catsDir, { recursive: true })
  const srcCats = path.join(ROOT, 'public/cats')
  if (fs.existsSync(srcCats)) {
    for (const f of fs.readdirSync(srcCats)) {
      fs.copyFileSync(path.join(srcCats, f), path.join(catsDir, f))
    }
    console.log('  cats GIFs copied')
  }

  // ─── Write manifest.json (with dist paths) ────────────────────────────────
  const srcManifest = JSON.parse(fs.readFileSync(path.join(ROOT, 'manifest.json'), 'utf8'))
  const distManifest = {
    ...srcManifest,
    background: {
      service_worker: 'background.js',
      type: 'module',
    },
    action: {
      default_popup: 'popup.html',
      default_icon: {
        '16': 'icons/icon16.png',
        '48': 'icons/icon48.png',
      },
    },
    content_scripts: [
      {
        matches: ['<all_urls>'],
        js: ['content.js'],
      },
    ],
    web_accessible_resources: [
      {
        resources: ['cats/*.gif'],
        matches: ['<all_urls>'],
      },
    ],
  }
  fs.writeFileSync(path.join(DIST, 'manifest.json'), JSON.stringify(distManifest, null, 2))
  console.log('  manifest.json written')

  console.log('\nBuild complete → dist/')
}

build().catch((err) => {
  console.error(err)
  process.exit(1)
})
