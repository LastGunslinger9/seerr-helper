import { handle } from './worker'

const stored: Record<string, string> = { seerr_base_url: 'http://seerr:5055', seerr_api_key: 'key' }
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } })

beforeEach(() => {
  global.chrome = { storage: { sync: { get: jest.fn().mockResolvedValue(stored) } } } as unknown as typeof chrome
})

it('asks for setup when nothing is saved', async () => {
  ;(chrome.storage.sync.get as jest.Mock).mockResolvedValue({})
  await expect(handle({ type: 'status', mediaType: 'movie', tmdbId: 1 })).resolves.toEqual({
    ok: false,
    setup: true,
    message: "Seerr isn't set up yet",
  })
})

it('returns the status of both qualities', async () => {
  global.fetch = jest.fn().mockResolvedValue(json({ mediaInfo: { status: 5, status4k: 1, mediaUrl: 'plex://x' } }))
  const reply = await handle({ type: 'status', mediaType: 'movie', tmdbId: 157336 })
  expect(reply).toMatchObject({ ok: true, seerrUrl: 'http://seerr:5055', status: { hd: { state: 'available' }, fourK: { state: 'request' } } })
  expect((global.fetch as jest.Mock).mock.calls[0][0]).toBe('http://seerr:5055/api/v1/movie/157336')
})

it('requests, then returns the fresh status', async () => {
  global.fetch = jest
    .fn()
    .mockResolvedValueOnce(json({ id: 1 }, 201))
    .mockResolvedValueOnce(json({ mediaInfo: { status: 1, status4k: 3 } }))
  const reply = await handle({ type: 'request', mediaType: 'tv', tmdbId: 87108, is4k: true })
  const [url, init] = (global.fetch as jest.Mock).mock.calls[0]
  expect(url).toBe('http://seerr:5055/api/v1/request')
  expect(JSON.parse(init.body)).toEqual({ mediaType: 'tv', mediaId: 87108, is4k: true, seasons: 'all' })
  expect(reply).toMatchObject({ ok: true, status: { fourK: { state: 'requested' } } })
})
