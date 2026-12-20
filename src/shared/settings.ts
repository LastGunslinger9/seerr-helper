export interface Settings {
  seerrUrl: string
  apiKey: string
}

// Storage key names are the ones 1.x used, so existing installs keep their settings.
const KEY = { seerrUrl: 'seerr_base_url', apiKey: 'seerr_api_key' } as const

export async function loadSettings(): Promise<Settings> {
  const s = await chrome.storage.sync.get(Object.values(KEY))
  return {
    seerrUrl: (s[KEY.seerrUrl] as string | undefined) ?? '',
    apiKey: (s[KEY.apiKey] as string | undefined) ?? '',
  }
}

export function saveSettings(settings: Settings): Promise<void> {
  return chrome.storage.sync.set({ [KEY.seerrUrl]: settings.seerrUrl, [KEY.apiKey]: settings.apiKey })
}
