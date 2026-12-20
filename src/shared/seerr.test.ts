import { RawMediaInfo, SeerrError, requestBody, seerrFetch, tier } from './seerr'

const info = (over: Partial<RawMediaInfo>): RawMediaInfo => ({ status: 1, status4k: 1, requests: [], ...over })
const req = (status: number, is4k: boolean, createdAt: string, displayName = 'Gunslinger') => ({
  status,
  is4k,
  createdAt,
  requestedBy: { displayName },
})

describe('tier', () => {
  it('is requestable when Seerr has never seen the title', () => {
    expect(tier(undefined, false).state).toBe('request')
    expect(tier(null, true).state).toBe('request')
  })

  it('is available with the Plex link for that quality', () => {
    const t = tier(info({ status: 5, mediaUrl: 'plex://hd', mediaUrl4k: 'plex://4k' }), false)
    expect(t).toMatchObject({ state: 'available', plexUrl: 'plex://hd' })
    expect(tier(info({ status4k: 5, mediaUrl4k: 'plex://4k' }), true).plexUrl).toBe('plex://4k')
  })

  it('reads pending, approved, declined and failed from the newest request of that quality', () => {
    const requests = [req(3, false, '2026-01-01'), req(1, false, '2026-02-01', 'FlyingFart010'), req(2, true, '2026-03-01')]
    expect(tier(info({ status: 2, requests }), false)).toMatchObject({ state: 'pending', requestedBy: 'FlyingFart010' })
    expect(tier(info({ status4k: 2, requests }), true).state).toBe('requested')
    expect(tier(info({ status: 2, requests: [req(3, false, '2026-01-01')] }), false).state).toBe('declined')
    expect(tier(info({ status: 2, requests: [req(4, false, '2026-01-01')] }), false).state).toBe('failed')
  })

  it('shows download progress across all files', () => {
    const t = tier(info({ status: 3, downloadStatus: [{ size: 100, sizeLeft: 50 }, { size: 300, sizeLeft: 50 }] }), false)
    expect(t.state).toBe('downloading')
    expect(t.progress).toBeCloseTo(0.75)
  })

  it('is requested (waiting) while processing with nothing downloading', () => {
    expect(tier(info({ status: 3 }), false).state).toBe('requested')
  })

  it('treats deleted media as requestable, without the old requester', () => {
    expect(tier(info({ status: 7, requests: [req(5, false, '2026-01-01')] }), false)).toMatchObject({
      state: 'request',
      requestedBy: null,
    })
  })
})

describe('requestBody', () => {
  it('asks for all seasons of a show', () => {
    expect(requestBody('tv', 87108, false)).toEqual({ mediaType: 'tv', mediaId: 87108, is4k: false, seasons: 'all' })
  })
  it('sends no seasons for a movie', () => {
    expect(requestBody('movie', 157336, true)).toEqual({ mediaType: 'movie', mediaId: 157336, is4k: true })
  })
})

describe('seerrFetch', () => {
  const answer = (status: number, body: unknown, type = 'application/json; charset=utf-8') =>
    jest.fn().mockResolvedValue(new Response(typeof body === 'string' ? body : JSON.stringify(body), { status, headers: { 'content-type': type } }))

  const call = () => seerrFetch('http://seerr:5055', 'key', '/movie/1')
  const failure = async () => call().catch((e: SeerrError) => ({ message: e.message, setup: e.setup }))

  it('returns the JSON body', async () => {
    global.fetch = answer(200, { mediaInfo: null })
    await expect(call()).resolves.toEqual({ mediaInfo: null })
  })

  it('points to the settings when Seerr cannot be reached', async () => {
    global.fetch = jest.fn().mockRejectedValue(new TypeError('Failed to fetch'))
    await expect(failure()).resolves.toEqual({ message: "Can't reach Seerr at http://seerr:5055", setup: true })
  })

  it('points to the settings when the API key is wrong', async () => {
    global.fetch = answer(403, { error: 'no' })
    await expect(failure()).resolves.toEqual({ message: 'Seerr rejected the API key', setup: true })
  })

  it('recognises a login page in front of Seerr', async () => {
    global.fetch = answer(200, '<html>Cloudflare Access</html>', 'text/html')
    await expect(failure()).resolves.toMatchObject({ setup: true })
  })

  it("passes Seerr's own error message through", async () => {
    global.fetch = answer(409, { message: 'Request for this media already exists.' })
    await expect(failure()).resolves.toEqual({ message: 'Request for this media already exists.', setup: false })
  })
})
