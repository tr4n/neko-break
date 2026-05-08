'use strict'

const { Resvg } = require('@resvg/resvg-js')
const fs = require('fs')
const path = require('path')

// ─── Cat face SVG (kawaii style, orange tabby) ────────────────────────────────
function catSVG(size) {
  const s = size
  const cx = s / 2
  const cy = s / 2 + s * 0.03
  const faceR = s * 0.41

  // Proportional helpers
  const u = (v) => (v * s) / 128

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${s}" height="${s}" viewBox="0 0 128 128">
  <defs>
    <radialGradient id="face" cx="50%" cy="45%" r="55%">
      <stop offset="0%"   stop-color="#FFCC80"/>
      <stop offset="100%" stop-color="#FF9800"/>
    </radialGradient>
    <radialGradient id="earInner" cx="50%" cy="70%" r="60%">
      <stop offset="0%" stop-color="#FF8A65"/>
      <stop offset="100%" stop-color="#FF7043"/>
    </radialGradient>
    <radialGradient id="eye" cx="38%" cy="32%" r="60%">
      <stop offset="0%"  stop-color="#81D4FA"/>
      <stop offset="60%" stop-color="#0288D1"/>
      <stop offset="100%" stop-color="#01579B"/>
    </radialGradient>
    <filter id="shadow" x="-20%" y="-20%" width="140%" height="140%">
      <feDropShadow dx="0" dy="2" stdDeviation="4" flood-color="rgba(0,0,0,0.22)"/>
    </filter>
  </defs>

  <!-- Ears (behind face) -->
  <!-- Left ear -->
  <polygon points="22,58  40,10  58,52" fill="#FF9800"/>
  <polygon points="27,55  40,18  54,50" fill="url(#earInner)"/>

  <!-- Right ear -->
  <polygon points="106,58  88,10  70,52" fill="#FF9800"/>
  <polygon points="101,55  88,18  74,50" fill="url(#earInner)"/>

  <!-- Face circle -->
  <circle cx="64" cy="68" r="52" fill="url(#face)" filter="url(#shadow)"/>

  <!-- Forehead stripe marks (tabby) -->
  <path d="M52,26 Q64,22 76,26" stroke="#E65100" stroke-width="2.5" fill="none" stroke-linecap="round" opacity="0.45"/>
  <path d="M55,33 Q64,30 73,33" stroke="#E65100" stroke-width="2"   fill="none" stroke-linecap="round" opacity="0.35"/>

  <!-- Eyes -->
  <!-- Left eye -->
  <ellipse cx="47" cy="62" rx="12" ry="13" fill="white"/>
  <circle  cx="47" cy="63" r="9"   fill="url(#eye)"/>
  <ellipse cx="47" cy="63" rx="5"  ry="7"  fill="#1A1A2E"/>
  <circle  cx="44" cy="59" r="2.5" fill="white"/>
  <circle  cx="50" cy="64" r="1.2" fill="white" opacity="0.7"/>

  <!-- Right eye -->
  <ellipse cx="81" cy="62" rx="12" ry="13" fill="white"/>
  <circle  cx="81" cy="63" r="9"   fill="url(#eye)"/>
  <ellipse cx="81" cy="63" rx="5"  ry="7"  fill="#1A1A2E"/>
  <circle  cx="78" cy="59" r="2.5" fill="white"/>
  <circle  cx="84" cy="64" r="1.2" fill="white" opacity="0.7"/>

  <!-- Nose -->
  <polygon points="64,75  60,80  68,80" fill="#F48FB1"/>
  <line x1="64" y1="80" x2="64" y2="84" stroke="#E91E63" stroke-width="1.5" stroke-linecap="round"/>

  <!-- Mouth -->
  <path d="M58,84 Q61,89 64,86 Q67,89 70,84"
        stroke="#D81B60" stroke-width="1.8" fill="none" stroke-linecap="round"/>

  <!-- Whiskers -->
  <line x1="20" y1="77" x2="53" y2="79" stroke="#BF360C" stroke-width="1.2" stroke-linecap="round" opacity="0.5"/>
  <line x1="20" y1="83" x2="53" y2="82" stroke="#BF360C" stroke-width="1.2" stroke-linecap="round" opacity="0.5"/>
  <line x1="20" y1="89" x2="53" y2="85" stroke="#BF360C" stroke-width="1.2" stroke-linecap="round" opacity="0.5"/>

  <line x1="108" y1="77" x2="75" y2="79" stroke="#BF360C" stroke-width="1.2" stroke-linecap="round" opacity="0.5"/>
  <line x1="108" y1="83" x2="75" y2="82" stroke="#BF360C" stroke-width="1.2" stroke-linecap="round" opacity="0.5"/>
  <line x1="108" y1="89" x2="75" y2="85" stroke="#BF360C" stroke-width="1.2" stroke-linecap="round" opacity="0.5"/>

  <!-- Cheek blush -->
  <ellipse cx="36" cy="82" rx="10" ry="6" fill="#FF8A65" opacity="0.28"/>
  <ellipse cx="92" cy="82" rx="10" ry="6" fill="#FF8A65" opacity="0.28"/>
</svg>`
}

const iconsDir = path.join(__dirname, '..', 'public', 'icons')
if (!fs.existsSync(iconsDir)) fs.mkdirSync(iconsDir, { recursive: true })

for (const size of [16, 48, 128]) {
  const svg = catSVG(size)
  const resvg = new Resvg(svg, {
    fitTo: { mode: 'width', value: size },
  })
  const png = resvg.render()
  const outPath = path.join(iconsDir, `icon${size}.png`)
  fs.writeFileSync(outPath, png.asPng())
  console.log(`  icon${size}.png generated (${png.asPng().length} bytes)`)
}
console.log('Icons ready.')
