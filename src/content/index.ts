import type { NekoMessage, Settings, CatConfig } from '../types'
import { DEFAULT_SETTINGS } from '../types'
import { getCatById, getRandomCat } from '../cats'

// ─── State ────────────────────────────────────────────────────────────────────
let tailHost: HTMLElement | null = null
let overlayHost: HTMLElement | null = null

// ─── Settings helper ──────────────────────────────────────────────────────────
async function getSettings(): Promise<Settings> {
  return new Promise((resolve) => {
    chrome.storage.sync.get('settings', (res) => {
      resolve((res['settings'] as Settings) ?? DEFAULT_SETTINGS)
    })
  })
}

// ─── Meow sound (Web Audio API synthesis — no audio file needed) ──────────────
function playMeow(): void {
  try {
    const AC =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
    const ctx = new AC()
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    const filter = ctx.createBiquadFilter()

    filter.type = 'bandpass'
    filter.frequency.value = 500
    filter.Q.value = 2.5

    osc.connect(filter)
    filter.connect(gain)
    gain.connect(ctx.destination)

    osc.type = 'sawtooth'
    const t = ctx.currentTime
    osc.frequency.setValueAtTime(380, t)
    osc.frequency.exponentialRampToValueAtTime(620, t + 0.1)
    osc.frequency.exponentialRampToValueAtTime(340, t + 0.35)
    osc.frequency.exponentialRampToValueAtTime(520, t + 0.5)
    osc.frequency.exponentialRampToValueAtTime(280, t + 0.72)

    gain.gain.setValueAtTime(0, t)
    gain.gain.linearRampToValueAtTime(0.15, t + 0.06)
    gain.gain.setValueAtTime(0.15, t + 0.55)
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.78)

    osc.start(t)
    osc.stop(t + 0.8)
    osc.onended = () => { ctx.close() }
  } catch {
    // AudioContext unavailable — silent fail
  }
}

// ─── CSS (injected into Shadow DOM — isolated from page styles) ───────────────
const TAIL_CSS = `
:host { all: initial; display: block; }

#neko-tail {
  position: fixed;
  bottom: 24px;
  right: 24px;
  z-index: 2147483646;
  font-size: 38px;
  cursor: pointer;
  animation: slideUp 0.6s cubic-bezier(0.34, 1.56, 0.64, 1) forwards,
             bob 2.4s ease-in-out 0.6s infinite;
  filter: drop-shadow(0 4px 14px rgba(0,0,0,0.28));
  user-select: none;
  -webkit-user-select: none;
  line-height: 1;
}

#neko-tail:hover {
  animation: none;
  transform: scale(1.3) rotate(-8deg);
  filter: drop-shadow(0 6px 18px rgba(0,0,0,0.38));
  transition: transform 0.2s ease, filter 0.2s ease;
}

#neko-tail .tip {
  position: absolute;
  right: 52px;
  bottom: 6px;
  background: rgba(0,0,0,0.72);
  color: #fff;
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', system-ui, sans-serif;
  font-size: 12px;
  padding: 5px 10px;
  border-radius: 8px;
  white-space: nowrap;
  pointer-events: none;
  opacity: 0;
  transform: translateX(6px);
  transition: opacity 0.2s, transform 0.2s;
}

#neko-tail:hover .tip {
  opacity: 1;
  transform: translateX(0);
}

@keyframes slideUp {
  from { transform: translateY(90px) scale(0.4); opacity: 0; }
  to   { transform: translateY(0) scale(1); opacity: 1; }
}

@keyframes bob {
  0%, 100% { transform: translateY(0) rotate(-8deg); }
  50%       { transform: translateY(-12px) rotate(8deg); }
}
`

const OVERLAY_CSS = `
:host { all: initial; display: block; }
*, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }

#neko-backdrop {
  position: fixed;
  inset: 0;
  z-index: 2147483647;
  background: rgba(0, 0, 0, 0.74);
  backdrop-filter: blur(7px);
  -webkit-backdrop-filter: blur(7px);
  display: flex;
  align-items: center;
  justify-content: center;
  animation: backdropIn 0.3s ease-out;
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', system-ui, sans-serif;
}

@keyframes backdropIn {
  from { opacity: 0; }
  to   { opacity: 1; }
}

.neko-card {
  background: #fff;
  border-radius: 28px;
  padding: 32px 40px 36px;
  max-width: 430px;
  width: 92vw;
  text-align: center;
  box-shadow: 0 28px 80px rgba(0,0,0,0.38);
  animation: cardIn 0.58s cubic-bezier(0.34, 1.56, 0.64, 1);
  position: relative;
  overflow: hidden;
}

.neko-card::before {
  content: '';
  position: absolute;
  top: 0; left: 0; right: 0;
  height: 5px;
  background: linear-gradient(90deg, var(--cat-color), var(--cat-accent));
}

@keyframes cardIn {
  0%   { transform: scale(0.35) translateY(50px); opacity: 0; }
  65%  { transform: scale(1.04) translateY(-4px); opacity: 1; }
  100% { transform: scale(1) translateY(0); opacity: 1; }
}

.neko-gif-wrap {
  width: 100%;
  height: 200px;
  overflow: hidden;
  border-radius: 16px;
  margin-bottom: 18px;
  background: #f5f5f5;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.neko-gif {
  width: 100%;
  height: 100%;
  object-fit: cover;
  border-radius: 16px;
  display: block;
  animation: gifIn 0.4s ease-out;
}

@keyframes gifIn {
  from { opacity: 0; transform: scale(0.95); }
  to   { opacity: 1; transform: scale(1); }
}

.neko-gif-fallback {
  font-size: 80px;
  line-height: 1;
  animation: catWiggle 2.8s ease-in-out infinite;
  transform-origin: bottom center;
}

@keyframes catWiggle {
  0%, 100% { transform: rotate(-4deg) scale(1); }
  20%       { transform: rotate(4deg) scale(1.07); }
  40%       { transform: rotate(-3deg) scale(1.03); }
  60%       { transform: rotate(3deg) scale(1.06); }
  80%       { transform: rotate(-2deg) scale(1.02); }
}

.neko-badge {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  background: var(--cat-color);
  color: #fff;
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 1.4px;
  text-transform: uppercase;
  padding: 4px 14px;
  border-radius: 20px;
  margin-bottom: 16px;
}

.neko-title {
  font-size: 24px;
  font-weight: 800;
  color: #111;
  margin-bottom: 10px;
  line-height: 1.3;
}

.neko-message {
  font-size: 15px;
  color: #555;
  line-height: 1.7;
  margin-bottom: 24px;
}

.neko-btn {
  width: 100%;
  padding: 15px;
  background: linear-gradient(135deg, var(--cat-color), var(--cat-accent));
  color: #fff;
  border: none;
  border-radius: 16px;
  font-size: 16px;
  font-weight: 700;
  cursor: pointer;
  box-shadow: 0 6px 20px rgba(0,0,0,0.2);
  transition: transform 0.18s ease, box-shadow 0.18s ease;
  letter-spacing: 0.3px;
}

.neko-btn:hover {
  transform: translateY(-3px);
  box-shadow: 0 10px 28px rgba(0,0,0,0.26);
}

.neko-btn:active {
  transform: translateY(-1px);
  box-shadow: 0 4px 12px rgba(0,0,0,0.2);
}

.neko-footer {
  margin-top: 14px;
  font-size: 12px;
  color: #bbb;
  letter-spacing: 0.5px;
}
`

// ─── Phase 1: Warning tail ────────────────────────────────────────────────────
function showTail(cat: CatConfig): void {
  if (tailHost) return

  tailHost = document.createElement('div')
  tailHost.id = 'nekobreak-tail-host'
  tailHost.style.cssText = 'all:unset;position:fixed;bottom:0;right:0;z-index:2147483646;'

  const shadow = tailHost.attachShadow({ mode: 'open' })
  const style = document.createElement('style')
  style.textContent = TAIL_CSS

  const tail = document.createElement('div')
  tail.id = 'neko-tail'
  tail.setAttribute('role', 'button')
  tail.setAttribute('aria-label', 'NekoBreak: Sắp đến giờ nghỉ — nhấn để bỏ qua')
  tail.innerHTML = `${cat.emoji}<span class="tip">Sắp đến giờ nghỉ! 🐾</span>`

  tail.addEventListener('click', () => {
    hideTail()
    // Fire-and-forget — tail click only dismisses the visual, no timer reset needed
    chrome.runtime.sendMessage({ action: 'tail_clicked' } as NekoMessage).catch(() => {})
  })

  shadow.appendChild(style)
  shadow.appendChild(tail)
  document.body.appendChild(tailHost)
}

function hideTail(): void {
  tailHost?.remove()
  tailHost = null
}

// ─── Phase 2: Full cat overlay ────────────────────────────────────────────────
function showOverlay(cat: CatConfig, settings: Settings): void {
  if (overlayHost) return
  hideTail()

  if (settings.soundEnabled) playMeow()

  const msg = cat.messages[Math.floor(Math.random() * cat.messages.length)]
  const gifUrl = chrome.runtime.getURL(cat.gifFile)

  overlayHost = document.createElement('div')
  overlayHost.id = 'nekobreak-overlay-host'
  overlayHost.style.cssText = 'all:unset;'

  const shadow = overlayHost.attachShadow({ mode: 'open' })

  const style = document.createElement('style')
  style.textContent = OVERLAY_CSS

  const backdrop = document.createElement('div')
  backdrop.id = 'neko-backdrop'

  const card = document.createElement('div')
  card.className = 'neko-card'
  card.style.cssText = `--cat-color:${cat.color};--cat-accent:${cat.accentColor};`

  // Build HTML with DOM APIs to avoid injection issues with special characters in text
  card.innerHTML = `
    <div class="neko-gif-wrap">
      <img class="neko-gif" src="${gifUrl}" alt=""
           onerror="this.style.display='none';this.nextElementSibling.style.display='block'"/>
      <span class="neko-gif-fallback" style="display:none">${cat.emoji}</span>
    </div>
    <span class="neko-badge">${cat.emoji} <span class="neko-badge-name"></span></span>
    <div class="neko-title">Đến giờ nghỉ rồi Sen! 🌟</div>
    <div class="neko-message neko-msg-text"></div>
    <button class="neko-btn" id="neko-dismiss">Đã đứng dậy rồi! 🐾</button>
    <div class="neko-footer">NekoBreak • Chăm sóc sức khỏe cho dev 🐱</div>
  `

  // Set text via textContent to safely handle any special characters
  const badgeName = card.querySelector('.neko-badge-name')
  if (badgeName) badgeName.textContent = cat.name
  const msgEl = card.querySelector('.neko-msg-text')
  if (msgEl) msgEl.textContent = msg

  backdrop.appendChild(card)
  shadow.appendChild(style)
  shadow.appendChild(backdrop)
  document.body.appendChild(overlayHost)

  shadow.querySelector<HTMLButtonElement>('#neko-dismiss')?.addEventListener('click', () => {
    dismissOverlay()
    chrome.runtime.sendMessage({ action: 'dismissed' } as NekoMessage).catch(() => {})
  })
}

function dismissOverlay(): void {
  overlayHost?.remove()
  overlayHost = null
}

// ─── Message listener ─────────────────────────────────────────────────────────
// IMPORTANT: return true to keep the message channel open while async work runs,
// then call sendResponse — without this, senders that await the response get
// "The message channel closed before a response was received" errors.
chrome.runtime.onMessage.addListener((msg: NekoMessage, _sender, sendResponse) => {
  ;(async () => {
    const settings = await getSettings()
    const cat = getCatById(settings.selectedCatId) ?? getRandomCat()

    switch (msg.action) {
      case 'show_tail':
        showTail(cat)
        break
      case 'show_cat':
        showOverlay(cat, settings)
        break
      case 'hide_all':
        hideTail()
        dismissOverlay()
        break
      default:
        break
    }
  })()
    .then(() => { sendResponse({ ok: true }) })
    .catch(() => { sendResponse({ ok: false }) })

  return true // Keep channel open for async sendResponse
})
