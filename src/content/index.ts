import css from './panel.css?inline'
import type { Message, Reply } from '../shared/messages'
import type { MediaType, Tier, TierState, TitleStatus } from '../shared/seerr'

interface Title {
  mediaType: MediaType
  tmdbId: number
}

const PANEL_WAIT_MS = 15_000

const LABEL: Record<TierState, string> = {
  request: 'Request',
  pending: 'Pending',
  requested: 'Requested',
  downloading: 'Downloading',
  partial: 'Partly available',
  available: 'Available',
  declined: 'Declined',
  failed: 'Failed',
  blocklisted: 'Blocklisted',
}

const title = findTitle()
if (title) void main(title)

/** The film or show on this page. Only the film's main page has the actions panel. */
function findTitle(): Title | null {
  if (!/^\/film\/[^/]+\/?$/.test(location.pathname)) return null
  const { tmdbId, tmdbType } = document.body.dataset
  if (tmdbId && (tmdbType === 'movie' || tmdbType === 'tv')) return { mediaType: tmdbType, tmdbId: Number(tmdbId) }
  // Shows: Letterboxd leaves the body attributes empty, but links to TMDB.
  const m = document.querySelector('a[data-track-action="TMDB"]')?.getAttribute('href')?.match(/\/(movie|tv)\/(\d+)/)
  return m ? { mediaType: m[1] as MediaType, tmdbId: Number(m[2]) } : null
}

async function main(title: Title): Promise<void> {
  const first = send({ type: 'status', ...title }) // ask Seerr while the sidebar is still loading
  const panel = await waitFor('ul.js-actions-panel')
  if (!panel) return
  const view = new Panel(panel, title)
  view.show(await first)
}

function send(msg: Message): Promise<Reply> {
  return chrome.runtime.sendMessage<Message, Reply>(msg).catch(() => ({
    ok: false as const,
    setup: false,
    message: 'The extension was updated or reloaded. Reload this page.',
  }))
}

function waitFor(selector: string): Promise<Element | null> {
  const found = document.querySelector(selector)
  if (found) return Promise.resolve(found)
  return new Promise(resolve => {
    const observer = new MutationObserver(() => {
      const el = document.querySelector(selector)
      if (el) done(el)
    })
    const timer = setTimeout(() => done(null), PANEL_WAIT_MS)
    function done(el: Element | null) {
      observer.disconnect()
      clearTimeout(timer)
      resolve(el)
    }
    observer.observe(document.body, { childList: true, subtree: true })
  })
}

function el<K extends keyof HTMLElementTagNameMap>(tag: K, cls: string, ...children: (Node | string)[]) {
  const node = document.createElement(tag)
  node.className = cls
  node.append(...children)
  return node
}

class Panel {
  private root: ShadowRoot
  private body: HTMLDivElement
  private seerrUrl = ''

  constructor(panel: Element, private title: Title) {
    const li = document.createElement('li')
    li.id = 'seerr-helper'
    li.style.padding = '0' // Letterboxd pads its own rows; ours lays itself out
    const shadowHost = document.createElement('div')
    li.append(shadowHost)
    this.root = shadowHost.attachShadow({ mode: 'open' })
    const style = document.createElement('style')
    style.textContent = css
    this.body = el('div', 'seerr')
    this.root.append(style, this.body)
    panel.append(li)
  }

  show(reply: Reply, problem?: string): void {
    this.body.replaceChildren()
    if (!reply.ok) {
      this.body.append(this.notice(reply.message, reply.setup))
      return
    }
    this.seerrUrl = reply.seerrUrl
    this.body.append(this.tiers(reply.status))
    if (problem) this.body.append(this.notice(problem, false))
  }

  private tiers(status: TitleStatus): HTMLDivElement {
    return el('div', 'tiers', this.tier('HD', status.hd, false, status), this.tier('4K', status.fourK, true, status))
  }

  private tier(quality: string, t: Tier, is4k: boolean, status: TitleStatus): HTMLButtonElement {
    const canRequest = t.state === 'request' || t.state === 'declined' || t.state === 'failed'
    const seerrPage = `${this.seerrUrl}/${this.title.mediaType}/${this.title.tmdbId}`
    const link = (t.state === 'available' || t.state === 'partial') && t.plexUrl ? t.plexUrl : seerrPage
    const action =
      t.state === 'request' ? '' : canRequest ? 'Request again' : link === t.plexUrl ? 'Open in Plex' : 'Open in Seerr'

    const btn = el(
      'button',
      `tier tier--${t.state}`,
      el('span', 'quality', quality),
      el('span', 'state', el('span', 'label', LABEL[t.state]), el('span', 'action', action)),
    )
    if (action) btn.classList.add('has-action')

    const sub = t.state === 'downloading' ? `${Math.round((t.progress ?? 0) * 100)}%` : t.requestedBy && t.state !== 'available' ? `by ${t.requestedBy}` : ''
    if (sub) btn.append(el('span', 'sub', sub))
    if (t.state === 'downloading') {
      const fill = el('i', '')
      fill.style.width = `${Math.round((t.progress ?? 0) * 100)}%`
      btn.append(el('span', 'bar', fill))
    }
    if (t.requestedBy && t.requestedAt) {
      btn.title = `Requested by ${t.requestedBy} on ${new Date(t.requestedAt).toLocaleDateString(undefined, { dateStyle: 'medium' })}`
    }

    btn.addEventListener('click', () => {
      if (canRequest) void this.request(btn, is4k, status)
      else window.open(link, '_blank', 'noopener')
    })
    return btn
  }

  private async request(btn: HTMLButtonElement, is4k: boolean, before: TitleStatus): Promise<void> {
    btn.disabled = true
    btn.classList.add('busy')
    btn.querySelector('.label')!.textContent = 'Requesting…'
    const reply = await send({ type: 'request', ...this.title, is4k })
    if (reply.ok) this.show(reply)
    else this.show({ ok: true, status: before, seerrUrl: this.seerrUrl }, `Request failed: ${reply.message}`)
  }

  private notice(message: string, setup: boolean): HTMLElement {
    const note = el('div', 'notice', el('span', 'message', message))
    if (setup) {
      const open = el('button', 'link', 'Open settings')
      open.addEventListener('click', () => void send({ type: 'openSettings' }))
      note.append(open)
    }
    return note
  }
}
