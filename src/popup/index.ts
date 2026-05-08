import type { Settings, NekoMessage } from '../types'
import { DEFAULT_SETTINGS } from '../types'
import { CATS } from '../cats'

// ─── State ────────────────────────────────────────────────────────────────────
let settings: Settings = { ...DEFAULT_SETTINGS }
let catIndex = 0
let statusTimer: ReturnType<typeof setInterval> | null = null

// ─── DOM refs ─────────────────────────────────────────────────────────────────
const $toggleEnabled = document.getElementById('toggleEnabled') as HTMLInputElement
const $toggleSound = document.getElementById('toggleSound') as HTMLInputElement
const $statusDot = document.getElementById('statusDot') as HTMLSpanElement
const $statusText = document.getElementById('statusText') as HTMLSpanElement
const $brandIcon = document.getElementById('brandIcon') as HTMLSpanElement
const $catEmoji = document.getElementById('catEmoji') as HTMLSpanElement
const $catName = document.getElementById('catName') as HTMLSpanElement
const $catPrev = document.getElementById('catPrev') as HTMLButtonElement
const $catNext = document.getElementById('catNext') as HTMLButtonElement
const $intervalGroup = document.getElementById('intervalGroup') as HTMLDivElement
const $breakNowBtn = document.getElementById('breakNowBtn') as HTMLButtonElement
const $mainBody = document.getElementById('mainBody') as HTMLDivElement

// ─── Load & sync settings ────────────────────────────────────────────────────
async function load(): Promise<void> {
  const result = await chrome.storage.sync.get('settings')
  settings = (result['settings'] as Settings) ?? DEFAULT_SETTINGS
  catIndex = Math.max(0, CATS.findIndex((c) => c.id === settings.selectedCatId))
  render()
  scheduleStatus()
}

// Saves settings via the background service worker (which owns storage writes +
// timer restart logic). No direct storage.set here to avoid race conditions.
function save(patch: Partial<Settings>): void {
  settings = { ...settings, ...patch }
  chrome.runtime.sendMessage({ action: 'update_settings', payload: patch } as NekoMessage)
    .catch(() => {
      // Background SW might be warming up — write directly as fallback
      chrome.storage.sync.set({ settings }).catch(() => {})
    })
  render()
}

// ─── Render ───────────────────────────────────────────────────────────────────
function render(): void {
  $toggleEnabled.checked = settings.isEnabled
  $toggleSound.checked = settings.soundEnabled

  const dimmed = !settings.isEnabled
  $mainBody.style.opacity = dimmed ? '0.45' : '1'
  $mainBody.style.pointerEvents = dimmed ? 'none' : ''

  const cat = CATS[catIndex]
  const gifUrl = chrome.runtime.getURL(cat.gifFile)

  // Replace the cat preview with a GIF; fall back to emoji if it fails to load
  const img = document.createElement('img')
  img.src = gifUrl
  img.alt = cat.name
  img.style.cssText = 'width:72px;height:58px;object-fit:cover;border-radius:10px;display:block;margin:0 auto;'
  img.addEventListener('error', () => {
    $catEmoji.textContent = cat.emoji
  })
  $catEmoji.textContent = ''
  $catEmoji.appendChild(img)

  $catName.textContent = cat.name
  $brandIcon.textContent = cat.emoji

  document.querySelectorAll<HTMLButtonElement>('.chip').forEach((btn) => {
    btn.classList.toggle('active', Number(btn.dataset['value']) === settings.intervalMinutes)
  })
}

// ─── Status countdown ─────────────────────────────────────────────────────────
async function updateStatus(): Promise<void> {
  if (!settings.isEnabled) {
    setStatus('inactive', 'NekoBreak đang tắt')
    return
  }

  const alarms = await chrome.alarms.getAll()
  const breakAlarm = alarms.find((a) => a.name === 'nekobreak_break')

  if (!breakAlarm) {
    setStatus('loading', 'Đang khởi động timer... 🐱')
    return
  }

  const remaining = Math.max(0, breakAlarm.scheduledTime - Date.now())
  const mins = Math.floor(remaining / 60_000)
  const secs = Math.floor((remaining % 60_000) / 1_000)

  if (mins > 0) {
    setStatus('active', `Còn ${mins}p ${secs.toString().padStart(2, '0')}s nữa 🐾`)
  } else {
    setStatus('warning', `Còn ${secs} giây nữa! 😸`)
  }
}

function setStatus(type: 'active' | 'inactive' | 'loading' | 'warning', text: string): void {
  $statusText.textContent = text
  $statusDot.className = `status-dot ${type}`
}

function scheduleStatus(): void {
  updateStatus()
  if (statusTimer) clearInterval(statusTimer)
  statusTimer = setInterval(updateStatus, 1000)
}

// ─── Events ───────────────────────────────────────────────────────────────────
$toggleEnabled.addEventListener('change', () => {
  save({ isEnabled: $toggleEnabled.checked })
})

$toggleSound.addEventListener('change', () => {
  save({ soundEnabled: $toggleSound.checked })
})

$catPrev.addEventListener('click', () => {
  catIndex = (catIndex - 1 + CATS.length) % CATS.length
  save({ selectedCatId: CATS[catIndex].id })
})

$catNext.addEventListener('click', () => {
  catIndex = (catIndex + 1) % CATS.length
  save({ selectedCatId: CATS[catIndex].id })
})

$intervalGroup.addEventListener('click', (e) => {
  const btn = (e.target as HTMLElement).closest<HTMLButtonElement>('.chip')
  if (!btn) return
  save({ intervalMinutes: Number(btn.dataset['value']) })
})

// Fire-and-forget: send show_cat to the current active tab then close popup.
// We do NOT await sendMessage here — the content script may not respond
// (new tab, chrome:// pages, etc.) and we always want the popup to close.
$breakNowBtn.addEventListener('click', async () => {
  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true })
    if (tab?.id) {
      chrome.tabs.sendMessage(tab.id, { action: 'show_cat' } as NekoMessage).catch(() => {
        // Tab doesn't support content scripts — nothing to do
      })
    }
  } catch {
    // Query failed — unusual but non-fatal
  }
  window.close()
})

// ─── Init ─────────────────────────────────────────────────────────────────────
load()
