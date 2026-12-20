// Talking to Seerr, and turning its answers into what the Letterboxd panel shows.

export type MediaType = 'movie' | 'tv'

const TIMEOUT_MS = 15_000

/** A failure worth showing as-is. `setup` means the fix is in the extension's settings. */
export class SeerrError extends Error {
  constructor(message: string, readonly setup = false) {
    super(message)
  }
}

export async function seerrFetch<T>(seerrUrl: string, apiKey: string, path: string, init: RequestInit = {}): Promise<T> {
  let res: Response
  try {
    res = await fetch(`${seerrUrl}/api/v1${path}`, {
      ...init,
      headers: { 'X-Api-Key': apiKey, 'Content-Type': 'application/json' },
      signal: AbortSignal.timeout(TIMEOUT_MS),
    })
  } catch (err) {
    if (err instanceof DOMException && err.name === 'TimeoutError') {
      throw new SeerrError(`Seerr did not answer within ${TIMEOUT_MS / 1000} seconds`)
    }
    // Network failure, or Chrome holding back access to the address (it reports both the same way).
    throw new SeerrError(`Can't reach Seerr at ${seerrUrl}`, true)
  }

  if (res.status === 401 || res.status === 403) throw new SeerrError('Seerr rejected the API key', true)
  if (!res.headers.get('content-type')?.includes('application/json')) {
    // e.g. a Cloudflare Access login page in front of Seerr
    throw new SeerrError(`${seerrUrl} answered with a web page instead of Seerr's API. Use Seerr's direct address.`, true)
  }
  const body = (await res.json()) as T & { message?: string }
  if (!res.ok) throw new SeerrError(body.message || `Seerr answered with error ${res.status}`)
  return body
}

// ── Seerr's answer (only the fields used) ───────────────────────────────────

interface RawRequest {
  status: number // 1 pending approval, 2 approved, 3 declined, 4 failed, 5 completed
  is4k: boolean
  createdAt: string
  requestedBy?: { displayName?: string; username?: string }
}

interface RawDownload {
  size: number
  sizeLeft: number
}

export interface RawMediaInfo {
  status: number // 1 unknown, 2 pending, 3 processing, 4 partly available, 5 available, 6 blocklisted, 7 deleted
  status4k: number
  requests?: RawRequest[]
  downloadStatus?: RawDownload[]
  downloadStatus4k?: RawDownload[]
  mediaUrl?: string
  mediaUrl4k?: string
}

export interface RawTitle {
  mediaInfo?: RawMediaInfo | null
}

// ── What the panel shows ────────────────────────────────────────────────────

export type TierState =
  | 'request'
  | 'pending'
  | 'requested'
  | 'downloading'
  | 'partial'
  | 'available'
  | 'declined'
  | 'failed'
  | 'blocklisted'

export interface Tier {
  state: TierState
  progress: number | null // 0..1 while downloading
  requestedBy: string | null
  requestedAt: string | null
  plexUrl: string | null
}

export interface TitleStatus {
  hd: Tier
  fourK: Tier
}

export function tier(info: RawMediaInfo | null | undefined, is4k: boolean): Tier {
  const latest = (info?.requests ?? [])
    .filter(r => r.is4k === is4k)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))[0]
  const downloads = (is4k ? info?.downloadStatus4k : info?.downloadStatus) ?? []
  const base: Tier = {
    state: 'request',
    progress: null,
    requestedBy: latest ? latest.requestedBy?.displayName || latest.requestedBy?.username || null : null,
    requestedAt: latest?.createdAt ?? null,
    plexUrl: (is4k ? info?.mediaUrl4k : info?.mediaUrl) ?? null,
  }

  switch (info ? (is4k ? info.status4k : info.status) : 1) {
    case 5:
      return { ...base, state: 'available' }
    case 4:
      return { ...base, state: 'partial' }
    case 6:
      return { ...base, state: 'blocklisted' }
    case 3:
      return downloads.length ? { ...base, state: 'downloading', progress: progress(downloads) } : { ...base, state: 'requested' }
    case 2:
      if (latest?.status === 1) return { ...base, state: 'pending' }
      if (latest?.status === 2) return { ...base, state: 'requested' }
      if (latest?.status === 3) return { ...base, state: 'declined' }
      if (latest?.status === 4) return { ...base, state: 'failed' }
      return { ...base, requestedBy: null, requestedAt: null }
    default:
      return { ...base, requestedBy: null, requestedAt: null }
  }
}

function progress(downloads: RawDownload[]): number {
  const size = downloads.reduce((n, d) => n + d.size, 0)
  const left = downloads.reduce((n, d) => n + d.sizeLeft, 0)
  return size > 0 ? Math.min(1, Math.max(0, (size - left) / size)) : 0
}

export function titleStatus(title: RawTitle): TitleStatus {
  return { hd: tier(title.mediaInfo, false), fourK: tier(title.mediaInfo, true) }
}

/** Body for POST /request. Shows need a season list; "all" is what Seerr's own "request all seasons" sends. */
export function requestBody(mediaType: MediaType, tmdbId: number, is4k: boolean) {
  return { mediaType, mediaId: tmdbId, is4k, ...(mediaType === 'tv' ? { seasons: 'all' } : {}) }
}
