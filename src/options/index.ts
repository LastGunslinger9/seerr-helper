import { loadSettings, saveSettings } from '../shared/settings'
import { SeerrError, seerrFetch } from '../shared/seerr'

const form = document.getElementById('form') as HTMLFormElement
const urlInput = document.getElementById('url') as HTMLInputElement
const keyInput = document.getElementById('key') as HTMLInputElement
const saveBtn = document.getElementById('save') as HTMLButtonElement
const statusEl = document.getElementById('status') as HTMLParagraphElement

void loadSettings().then(s => {
  urlInput.value = s.seerrUrl
  keyInput.value = s.apiKey
})

function setStatus(text: string, kind: 'ok' | 'err' | '' = ''): void {
  statusEl.textContent = text
  statusEl.className = kind
}

form.addEventListener('submit', async event => {
  event.preventDefault()
  const seerrUrl = urlInput.value.trim().replace(/\/+$/, '')
  const apiKey = keyInput.value.trim()

  let origin: string
  try {
    const url = new URL(seerrUrl)
    if (url.protocol !== 'http:' && url.protocol !== 'https:') throw new Error()
    origin = url.origin
  } catch {
    return setStatus('Enter the full address, starting with http:// or https://', 'err')
  }
  if (!apiKey) return setStatus('Enter the API key', 'err')

  // Must run straight from the click: Chrome only shows its Allow prompt for a user action.
  const allowed = await chrome.permissions.request({ origins: [`${origin}/*`] })
  if (!allowed) return setStatus('Chrome was not allowed to reach that address', 'err')

  saveBtn.disabled = true
  setStatus('Checking…')
  try {
    const me = await seerrFetch<{ displayName?: string; username?: string }>(seerrUrl, apiKey, '/auth/me')
    await saveSettings({ seerrUrl, apiKey })
    setStatus(`Saved. Connected to Seerr as ${me.displayName || me.username || 'your account'}.`, 'ok')
  } catch (err) {
    setStatus(err instanceof SeerrError ? err.message : 'Could not check the connection', 'err')
  } finally {
    saveBtn.disabled = false
  }
})
