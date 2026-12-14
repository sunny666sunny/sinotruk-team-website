import assert from 'node:assert/strict'
import test from 'node:test'

import { serperSearch } from '../lib/ai/serper'
import { getSettingValue } from '../lib/settings'
import { createCrossVerifyHandler } from '../pages/api/admin/ai/crossverify'

function response() {
  return { statusCode: 0, payload: undefined as unknown, status(code: number) { this.statusCode = code; return this }, json(payload: unknown) { this.payload = payload; return this } }
}

test('serperSearch calls the Serper endpoint and flattens organic results', async () => {
  let sent: any
  const fetch = async (url: RequestInfo | URL, init?: RequestInit): Promise<Response> => {
    sent = { url, init }
    return { ok: true, status: 200, async json() { return { organic: [{ title: 'T1', link: 'https://a/x', snippet: 'S1 snippet' }, { title: 'T2', link: 'https://b/y', snippet: '' }] as any } }, async text() { return '' } } as unknown as Response
  }
  const hits = await serperSearch('HOWO truck', { apiKey: 'k-123', fetch })
  assert.equal(sent.init.headers['x-api-key'], 'k-123')
  assert.equal(JSON.parse(sent.init.body).gl, 'en')
  assert.deepEqual(hits, [{ title: 'T1', link: 'https://a/x', snippet: 'S1 snippet' }, { title: 'T2', link: 'https://b/y', snippet: '' }])
})

test('serperSearch throws without an api key', async () => {
  await assert.rejects(() => serperSearch('q', { apiKey: '' } as any), /SERPER_API_KEY/)
})

test('serperSearch surfaces HTTP failures', async () => {
  const fetch = async (): Promise<Response> => ({ ok: false, status: 401, async text() { return 'unauthorized' } } as unknown as Response)
  await assert.rejects(() => serperSearch('q', { apiKey: 'k', fetch }), /HTTP 401/)
})

test('getSettingValue returns the stored value or null', async () => {
  const db = { setting: { findUnique: async ({ where }: any) => where.key === 'serper_api_key' ? { value: 'db-key' } : null } }
  assert.equal(await getSettingValue('serper_api_key', db as any), 'db-key')
  assert.equal(await getSettingValue('missing', db as any), null)
})

test('crossverify uses Serper results to fill missing source content when enabled', async () => {
  let searchQuery = ''
  const handler = createCrossVerifyHandler({
    getAdminSession: () => ({ id: 'admin' }),
    parseForm: async () => [{ topic: 'Dump trucks', useSearch: '1' }, {}],
    getApiKey: async () => 'k-123',
    search: async (q: string) => { searchQuery = q; return [{ title: 'Found A', link: 'https://a/x', snippet: 'guard rail' }, { title: 'Found B', link: 'https://b/y', snippet: 'grade hill' }] },
    completeJson: async () => ({ title: 'Dump Trucks', slug: 'dump-trucks', excerpt: 'e', body: 'b', seoTitle: 's', seoDescription: 'd', keywords: [], relatedProductIds: [] }),
    prisma: { contentJob: { create: async () => ({ id: 'job-7' }) } },
    saveDraft: async () => ({ newsId: 'news-7' }),
  } as any)
  const res = response()
  await handler({ method: 'POST', headers: {}, cookies: {} } as any, res as any)
  assert.equal(res.statusCode, 201)
  assert.equal(searchQuery, 'Dump trucks')
  const r = (res.payload as any).result
  assert.equal(r.searchUsed, true)
  assert.equal(r.searchHits, 2)
  assert.equal(r.jobId, 'job-7')
})

test('crossverify reports missing Serper key with a clear message', async () => {
  const handler = createCrossVerifyHandler({
    getAdminSession: () => ({ id: 'admin' }),
    parseForm: async () => [{ topic: 'Trucks', useSearch: '1' }, {}],
    getApiKey: async () => null,
  } as any)
  const res = response()
  await handler({ method: 'POST', headers: {}, cookies: {} } as any, res as any)
  assert.equal(res.statusCode, 400)
  assert.match((res.payload as any).error, /SERPER_API_KEY 未配置/)
})

test('crossverify parses formidable array-valued fields and uses Serper search', async () => {
  let searchQuery = ''
  const handler = createCrossVerifyHandler({
    getAdminSession: () => ({ id: 'admin' }),
    parseForm: async () => [{ topic: ['Dump trucks'], useSearch: ['1'] }, {}],
    getApiKey: async () => 'k',
    search: async (q: string) => { searchQuery = q; return [{ title: 'Web', link: 'https://w/x', snippet: 'From web' }] },
    completeJson: async () => ({ title: 'T', slug: 't', excerpt: 'e', body: 'b', seoTitle: 's', seoDescription: 'd', keywords: [], relatedProductIds: [] }),
    prisma: { contentJob: { create: async () => ({ id: 'job-arr' }) } },
    saveDraft: async () => ({ newsId: 'news-arr' }),
  } as any)
  const res = response()
  await handler({ method: 'POST', headers: {}, cookies: {} } as any, res as any)
  assert.equal(res.statusCode, 201, (res.payload as any)?.error)
  assert.equal(searchQuery, 'Dump trucks')
  assert.equal((res.payload as any).result.searchHits, 1)
})

test('crossverify works with search + links combined', async () => {
  const handler = createCrossVerifyHandler({
    getAdminSession: () => ({ id: 'admin' }),
    parseForm: async () => [{ topic: 'Trucks', links: 'https://a.example/x', useSearch: '1' }, {}],
    getApiKey: async () => 'k',
    fetchLink: async () => ({ label: 'a.example', url: 'https://a.example/x', facts: ['From link fact'] }),
    search: async () => [{ title: 'Web', link: 'https://w/x', snippet: 'From web fact' }],
    completeJson: async () => ({ title: 'T', slug: 't', excerpt: 'e', body: 'b', seoTitle: 's', seoDescription: 'd', keywords: [], relatedProductIds: [] }),
    prisma: { contentJob: { create: async () => ({ id: 'job-8' }) } },
    saveDraft: async () => ({ newsId: 'news-8' }),
  } as any)
  const res = response()
  await handler({ method: 'POST', headers: {}, cookies: {} } as any, res as any)
  assert.equal(res.statusCode, 201)
  assert.equal((res.payload as any).result.searchUsed, true)
})