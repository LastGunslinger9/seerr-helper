import type { MediaType, TitleStatus } from './seerr'

export type Message =
  | { type: 'status'; mediaType: MediaType; tmdbId: number }
  | { type: 'request'; mediaType: MediaType; tmdbId: number; is4k: boolean }
  | { type: 'openSettings' }

export type Reply =
  | { ok: true; status: TitleStatus; seerrUrl: string }
  | { ok: false; message: string; setup: boolean }
