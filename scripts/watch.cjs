'use strict'

const esbuild = require('esbuild')
const fs = require('fs')
const path = require('path')

const ROOT = path.join(__dirname, '..')
const DIST = path.join(ROOT, 'dist')

const shared = {
  bundle: true,
  platform: 'browser',
  target: ['chrome112'],
  minify: false,
}

function copyStatics() {
  fs.mkdirSync(path.join(DIST, 'icons'), { recursive: true })
  const srcIcons = path.join(ROOT, 'public/icons')
  if (fs.existsSync(srcIcons)) {
    for (const f of fs.readdirSync(srcIcons)) {
      fs.copyFileSync(path.join(srcIcons, f), path.join(DIST, 'icons', f))
    }
  }

  fs.mkdirSync(path.join(DIST, 'cats'), { recursive: true })
  const srcCats = path.join(ROOT, 'public/cats')
  if (fs.existsSync(srcCats)) {
    for (const f of fs.readdirSync(srcCats)) {
      fs.copyFileSync(path.join(srcCats, f), path.join(DIST, 'cats', f))
    }
  }

  fs.copyFileSync(
    path.join(ROOT, 'src/popup/index.html'),
    path.join(DIST, 'popup.html')
  )

  const srcManifest = JSON.parse(fs.readFileSync(path.join(ROOT, 'manifest.json'), 'utf8'))
  const distManifest = {
    ...srcManifest,
    background: { service_worker: 'background.js', type: 'module' },
    action: { default_popup: 'popup.html', default_icon: { '16': 'icons/icon16.png', '48': 'icons/icon48.png' } },
    content_scripts: [{ matches: ['<all_urls>'], js: ['content.js'] }],
    web_accessible_resources: [{ resources: ['cats/*.gif'], matches: ['<all_urls>'] }],
  }
  fs.writeFileSync(path.join(DIST, 'manifest.json'), JSON.stringify(distManifest, null, 2))
}

async function main() {
  fs.mkdirSync(DIST, { recursive: true })
  copyStatics()

  const ctxBackground = await esbuild.context({ ...shared, entryPoints: [path.join(ROOT, 'src/background/index.ts')], outfile: path.join(DIST, 'background.js'), format: 'esm' })
  const ctxContent    = await esbuild.context({ ...shared, entryPoints: [path.join(ROOT, 'src/content/index.ts')],    outfile: path.join(DIST, 'content.js'),    format: 'iife' })
  const ctxPopupJs    = await esbuild.context({ ...shared, entryPoints: [path.join(ROOT, 'src/popup/index.ts')],      outfile: path.join(DIST, 'popup.js'),      format: 'iife' })
  const ctxPopupCss   = await esbuild.context({ entryPoints: [path.join(ROOT, 'src/popup/style.css')],                outfile: path.join(DIST, 'popup.css'),     bundle: true })

  await Promise.all([
    ctxBackground.watch(),
    ctxContent.watch(),
    ctxPopupJs.watch(),
    ctxPopupCss.watch(),
  ])

  console.log('Watching for changes... (load dist/ as unpacked extension in Chrome)')
}

main().catch((err) => { console.error(err); process.exit(1) })
