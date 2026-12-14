import assert from 'node:assert/strict'
import test from 'node:test'

import { createContentJobDetailHandler } from '../pages/api/admin/content-jobs/[id]'

const ARTICLE = {
  title: 'HOWO Dump Truck Guide', slug: 'howo-dump-guide', excerpt: 'excerpt', body: 'body',
  seoTitle: 'seo', seoDescription: 'desc', keywords: ['howo'], relatedProductIds: ['/products/heavy-truck'],
  sourceUrl: 'https://publisher.example/a', sourceTitle: 'A', sourceDate: '2026-01-01',
}

function response() {
  return { statusCode: 0, payload: undefined as unknown, status(code: number) { this.statusCode = code; return this }, json(payload: unknown) { this.payload = payload; return this } }
}

test('job detail requires admin auth', async () => {
  const handler = createContentJobDetailHandler({ getAdminSession: () => null } as any)
  const res = response()
  await handler({ method: 'GET', query: { id: 'j1' }, headers: {}, cookies: {} } as any, res as any)
  assert.equal(res.statusCode, 401)
})

test('job detail GET resolves a stored draft payload', async () => {
  const handler = createContentJobDetailHandler({
    getAdminSession: () => ({ id: 'admin' }),
    prisma: { contentJob: { findUnique: async () => ({ id: 'j1', status: 'draft', generatedPayload: JSON.stringify(ARTICLE) }) } },
  } as any)
  const res = response()
  await handler({ method: 'GET', query: { id: 'j1' }, headers: {}, cookies: {} } as any, res as any)
  assert.equal(res.statusCode, 200)
  assert.deepEqual((res.payload as any).article, ARTICLE)
})

test('job detail publish sends the edited article to the publish step', async () => {
  let publishedArgs: any
  const handler = createContentJobDetailHandler({
    getAdminSession: () => ({ id: 'admin' }),
    prisma: { contentJob: { findUnique: async () => ({ id: 'j1', status: 'draft' }) } },
    publish: async (article: any, jobId: string) => { publishedArgs = { article, jobId }; return { newsId: 'n1' } },
  } as any)
  const res = response()
  await handler({ method: 'POST', query: { id: 'j1' }, headers: {}, cookies: {}, body: { action: 'publish', article: { ...ARTICLE, title: 'Edited Title' } } } as any, res as any)
  assert.equal(res.statusCode, 200)
  assert.equal(publishedArgs.article.title, 'Edited Title')
  assert.equal(publishedArgs.jobId, 'j1')
  assert.equal((res.payload as any).result.status, 'published')
})

test('job detail publish rejects incomplete article', async () => {
  const handler = createContentJobDetailHandler({ getAdminSession: () => ({ id: 'admin' }), prisma: { contentJob: { findUnique: async () => ({ id: 'j1', status: 'draft' }) } } } as any)
  const res = response()
  await handler({ method: 'POST', query: { id: 'j1' }, headers: {}, cookies: {}, body: { action: 'publish', article: { title: 't' } } } as any, res as any)
  assert.equal(res.statusCode, 400)
})

test('job detail retry requeues a failed job then regenerates', async () => {
  let updates: any[] = []
  let ran = false
  const handler = createContentJobDetailHandler({
    getAdminSession: () => ({ id: 'admin' }),
    prisma: { contentJob: { findUnique: async () => ({ id: 'j1', status: 'failed' }), update: async (args: any) => { updates.push(args); return args.data } } },
    run: async () => { ran = true; return { status: 'draft' } },
  } as any)
  const res = response()
  await handler({ method: 'POST', query: { id: 'j1' }, headers: {}, cookies: {}, body: { action: 'retry' } } as any, res as any)
  assert.equal(res.statusCode, 201)
  assert.equal(updates[0].data.status, 'queued')
  assert.equal(ran, true)
})

test('job detail retry is rejected for a non-retryable status', async () => {
  const handler = createContentJobDetailHandler({
    getAdminSession: () => ({ id: 'admin' }),
    prisma: { contentJob: { findUnique: async () => ({ id: 'j1', status: 'processing' }), update: async () => ({}) } },
    run: async () => ({ status: 'failed' }),
  } as any)
  const res = response()
  await handler({ method: 'POST', query: { id: 'j1' }, headers: {}, cookies: {}, body: { action: 'retry' } } as any, res as any)
  assert.equal(res.statusCode, 400)
})