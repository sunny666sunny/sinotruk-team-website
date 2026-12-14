import assert from 'node:assert/strict'
import test from 'node:test'

import { buildCrossPrompt, crossValidate, factsFromText } from '../lib/content-automation/crossverify'
import { createCrossVerifyHandler } from '../pages/api/admin/ai/crossverify'

const ARTICLE = {
  title: 'HOWO Dump Truck Guide', slug: 'howo-dump-guide', excerpt: 'excerpt', body: 'body',
  seoTitle: 'seo', seoDescription: 'desc', keywords: ['howo'], relatedProductIds: ['/products/heavy-truck'],
  sourceUrl: 'https://publisher.example/a', sourceTitle: 'A',
}

function response() {
  return { statusCode: 0, payload: undefined as unknown, status(code: number) { this.statusCode = code; return this }, json(payload: unknown) { this.payload = payload; return this } }
}

test('crossValidate splits facts into corroborated vs single by source count', () => {
  const set = crossValidate([
    { label: 's1', facts: ['A happens', 'B happens', 'Shared fact'] },
    { label: 's2', facts: ['Shared fact', 'A happens', 'C happens'] },
  ])
  const corroborated = set.corroborated.map(f => f.text)
  assert.ok(corroborated.includes('A happens'))
  assert.ok(corroborated.includes('Shared fact'))
  assert.equal(set.single.map(f => f.text).sort().join(','), 'B happens,C happens')
})

test('factsFromText splits paragraphs and ignores short lines', () => {
  const { facts } = factsFromText('cotest.md', 'Short.\n\nA sufficiently long paragraph about procurement facts for the commercial truck market.' )
  assert.equal(facts.length, 1)
  assert.match(facts[0], /commercial truck market/)
})

test('buildCrossPrompt biases toward corroborated facts and forbids fabrication', () => {
  const prompt = buildCrossPrompt({ topic: 't', corroborated: [{ text: 'Verified fact', sources: ['s1', 's2'] }], single: [{ text: 'Loose claim', sources: ['s1'] }] }, 'Trucks')
  assert.match(prompt, /Verified fact/)
  assert.match(prompt, /CORROBORATED/)
  assert.match(prompt, /never imply the draft is approved/)
})

test('crossverify requires auth', async () => {
  const handler = createCrossVerifyHandler({ getAdminSession: () => null } as any)
  const res = response()
  await handler({ method: 'POST', headers: {}, cookies: {} } as any, res as any)
  assert.equal(res.statusCode, 401)
})

test('crossverify rejects when no topic, link, or file is provided', async () => {
  const handler = createCrossVerifyHandler({
    getAdminSession: () => ({ id: 'admin' }),
    parseForm: async () => [{ topic: '', links: '' }, {}],
  } as any)
  const res = response()
  await handler({ method: 'POST', headers: {}, cookies: {} } as any, res as any)
  assert.equal(res.statusCode, 400)
})

test('crossverify generates a draft from sources and persists the job', async () => {
  let jobCreate: any
  const handler = createCrossVerifyHandler({
    getAdminSession: () => ({ id: 'admin' }),
    parseForm: async () => [{ topic: 'Trucks', links: 'https://a.example/x' }, {}],
    fetchLink: async () => ({ label: 'a.example', url: 'https://a.example/x', facts: ['Fetch verified fact'] }),
    completeJson: async () => ARTICLE,
    prisma: { contentJob: { create: async (args: any) => { jobCreate = args.data; return { id: 'job-9' } } } },
    saveDraft: async () => ({ newsId: 'news-1' }),
  } as any)
  const res = response()
  await handler({ method: 'POST', headers: {}, cookies: {} } as any, res as any)
  assert.equal(res.statusCode, 201)
  assert.equal(jobCreate.status, 'queued')
  assert.equal(jobCreate.sourceTitle, 'Trucks')
  assert.equal((res.payload as any).result.newsId, 'news-1')
  assert.equal((res.payload as any).result.jobId, 'job-9')
})

test('crossverify reports a clear error when no source content could be extracted', async () => {
  const handler = createCrossVerifyHandler({
    getAdminSession: () => ({ id: 'admin' }),
    parseForm: async () => [{ topic: '', links: 'https://a.example/x' }, {}],
    fetchLink: async () => null,
  } as any)
  const res = response()
  await handler({ method: 'POST', headers: {}, cookies: {} } as any, res as any)
  assert.equal(res.statusCode, 400)
})