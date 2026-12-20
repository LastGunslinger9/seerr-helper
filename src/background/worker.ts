import type { Message, Reply } from '../shared/messages'
import { loadSettings } from '../shared/settings'
import { RawTitle, SeerrError, requestBody, seerrFetch, titleStatus } from '../shared/seerr'

export async function handle(msg: Exclude<Message, { type: 'openSettings' }>): Promise<Reply> {
  try {
    const { seerrUrl, apiKey } = await loadSettings()
    if (!seerrUrl || !apiKey) return { ok: false, setup: true, message: "Seerr isn't set up yet" }

    if (msg.type === 'request') {
      await seerrFetch(seerrUrl, apiKey, '/request', {
        method: 'POST',
        body: JSON.stringify(requestBody(msg.mediaType, msg.tmdbId, msg.is4k)),
      })
    }
    const title = await seerrFetch<RawTitle>(seerrUrl, apiKey, `/${msg.mediaType}/${msg.tmdbId}`)
    return { ok: true, status: titleStatus(title), seerrUrl }
  } catch (err) {
    if (err instanceof SeerrError) return { ok: false, setup: err.setup, message: err.message }
    return { ok: false, setup: false, message: err instanceof Error ? err.message : String(err) }
  }
}

if (typeof chrome !== 'undefined' && chrome.runtime?.onMessage) {
  chrome.runtime.onMessage.addListener((msg: Message, _sender, reply) => {
    if (msg.type === 'openSettings') {
      void chrome.runtime.openOptionsPage()
      return false
    }
    handle(msg).then(reply)
    return true // reply comes later
  })
  chrome.action.onClicked.addListener(() => void chrome.runtime.openOptionsPage())
}
