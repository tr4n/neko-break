import type { Settings, NekoMessage } from '../types'
import { DEFAULT_SETTINGS } from '../types'

const ALARM_WARNING = 'nekobreak_warning'
const ALARM_BREAK = 'nekobreak_break'

async function getSettings(): Promise<Settings> {
  const result = await chrome.storage.sync.get('settings')
  return (result['settings'] as Settings) ?? DEFAULT_SETTINGS
}

async function clearTimers(): Promise<void> {
  await chrome.alarms.clear(ALARM_WARNING)
  await chrome.alarms.clear(ALARM_BREAK)
}

async function startTimers(settings: Settings): Promise<void> {
  await clearTimers()
  if (!settings.isEnabled) return

  const interval = settings.intervalMinutes
  // Only create warning alarm if there's meaningful lead time (> 5 min interval)
  if (interval > 5) {
    chrome.alarms.create(ALARM_WARNING, { delayInMinutes: interval - 5 })
  }
  chrome.alarms.create(ALARM_BREAK, { delayInMinutes: interval })
}

async function sendToTab(tabId: number, action: NekoMessage['action']): Promise<void> {
  try {
    await chrome.tabs.sendMessage(tabId, { action } as NekoMessage)
  } catch {
    // Tab doesn't have content script (chrome://, about://, new tab, etc.)
  }
}

// ─── Alarm handler ────────────────────────────────────────────────────────────
chrome.alarms.onAlarm.addListener(async (alarm) => {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true })
  if (!tab?.id) return

  if (alarm.name === ALARM_WARNING) {
    await sendToTab(tab.id, 'show_tail')
  } else if (alarm.name === ALARM_BREAK) {
    await sendToTab(tab.id, 'show_cat')
  }
})

// ─── Message handler ──────────────────────────────────────────────────────────
chrome.runtime.onMessage.addListener((message: NekoMessage, _sender, sendResponse) => {
  ;(async () => {
    switch (message.action) {
      // User dismissed the overlay — restart the break timer
      case 'dismissed':
      case 'start_timer': {
        const s = await getSettings()
        await startTimers(s)
        break
      }

      case 'stop_timer': {
        await clearTimers()
        break
      }

      // Popup changed a setting — persist it and update timers accordingly
      case 'update_settings': {
        const current = await getSettings()
        const updated: Settings = { ...current, ...message.payload }
        await chrome.storage.sync.set({ settings: updated })
        if (updated.isEnabled) {
          await startTimers(updated)
        } else {
          await clearTimers()
        }
        break
      }

      // Tail click is just UI — no timer change needed
      case 'tail_clicked':
        break

      default:
        break
    }

    sendResponse({ ok: true })
  })().catch(() => {
    sendResponse({ ok: false })
  })

  return true // Keep channel open for async sendResponse
})

// ─── Lifecycle ────────────────────────────────────────────────────────────────
chrome.runtime.onInstalled.addListener(async () => {
  const existing = await chrome.storage.sync.get('settings')
  const settings: Settings = (existing['settings'] as Settings) ?? DEFAULT_SETTINGS
  // Write defaults only on first install
  if (!existing['settings']) {
    await chrome.storage.sync.set({ settings })
  }
  if (settings.isEnabled) await startTimers(settings)
})

chrome.runtime.onStartup.addListener(async () => {
  const settings = await getSettings()
  if (settings.isEnabled) await startTimers(settings)
})
