export interface Settings {
  intervalMinutes: number
  soundEnabled: boolean
  selectedCatId: string
  isEnabled: boolean
}

export const DEFAULT_SETTINGS: Settings = {
  intervalMinutes: 60,
  soundEnabled: true,
  selectedCatId: 'orange',
  isEnabled: true,
}

export interface NekoMessage {
  action:
    | 'show_tail'
    | 'show_cat'
    | 'hide_all'
    | 'dismissed'
    | 'tail_clicked'
    | 'update_settings'
    | 'start_timer'
    | 'stop_timer'
  payload?: Partial<Settings>
}

export interface CatConfig {
  id: string
  name: string
  emoji: string
  gifFile: string
  color: string
  accentColor: string
  messages: string[]
}
