import test from 'node:test'
import assert from 'node:assert/strict'

import { completeJson } from '../lib/ai/glm'
import { generateDraftFromJob } from '../lib/content-automation/generate-draft'
import { createContentGenerateHandler } from '../pages/api/admin/ai/generate'

function createResponse() {
  return {
    statusCode: 200,
    body: undefined as unknown,
    status(code: number) { this.statusCode = code; return this },
    json(body: unknown) { this.body = body; return this },
  }
}

test('生成触发接口拒绝未认证请求', async () => {
  const handler = createContentGenerateHandler({ getAdminSession: () => null, run: async () => ({ status: 'draft' }) })
  const response = createResponse()
  await handler({ method: 'POST', query: {}, headers: {}, body: { jobId: 'x' } } as any, response as any)
  assert.equal(response.statusCode, 401)
})

test('生成触发接口以 jobId 调用生成器', async () => {
  const calls: string[] = []
  const handler = createContentGenerateHandler({ getAdminSession: () => ({ id: 'admin', username: 'admin' }), run: async (jobId: string) => { calls.push(jobId); return { status: 'draft' } } })
  const response = createResponse()
  await handler({ method: 'POST', query: {}, headers: {}, body: { jobId: 'job-9' } } as any, response as any)
  assert.deepEqual(calls, ['job-9'])
  assert.equal(response.statusCode, 201)
  assert.deepEqual((response.body as any).result, { status: 'draft' })
})

test('生成触发接口缺少 jobId 时返回 400', async () => {
  const handler = createContentGenerateHandler({ getAdminSession: () => ({ id: 'admin', username: 'admin' }), run: async () => ({ status: 'draft' }) })
  const response = createResponse()
  await handler({ method: 'POST', query: {}, headers: {}, body: {} } as any, response as any)
  assert.equal(response.statusCode, 400)
})

function jsonResponse(value: unknown, init: { status?: number; statusText?: string } = {}) {
  return new Response(JSON.stringify(value), { status: init.status || 200, headers: { 'content-type': 'application/json' } })
}

test('completeJson 使用 GLM_API_KEY 与默认模型 glm-4.5-flash 并解析 JSON', async () => {
  const article = { title: 'How to Choose a Dump Truck' }

  const calls: any[] = []
  const result = await (completeJson as any)('PROMPT', {
    env: { GLM_API_KEY: 'test-key' },
    fetch: async (url: any, init: any) => {
      calls.push({ url, headers: init.headers, body: JSON.parse(init.body) })
      return jsonResponse({ choices: [{ message: { content: JSON.stringify(article) } }] })
    },
  } as any)

  assert.deepEqual(result, article)
  assert.equal(calls[0].url, 'https://open.bigmodel.cn/api/paas/v4/chat/completions')
  assert.equal(calls[0].headers.authorization, 'Bearer test-key')
  assert.equal(calls[0].body.model, 'glm-4.5-flash')
})

test('completeJson 支持 GLM_MODEL 覆盖模型名', async () => {
  const calls: any[] = []
  await (completeJson as any)('P', { env: { GLM_API_KEY: 'k', GLM_MODEL: 'glm-4.6' }, fetch: async (_u: any, init: any) => { calls.push(JSON.parse(init.body).model); return jsonResponse({ choices: [{ message: { content: '{}' } }] }) } } as any)
  assert.equal(calls[0], 'glm-4.6')
})

test('completeJson 缺少 GLM_API_KEY 时抛错且不发请求', async () => {
  let called = false
  await assert.rejects(() => (completeJson as any)('P', { env: {}, fetch: async () => { called = true; return jsonResponse({}) } } as any), /GLM_API_KEY/)
  assert.equal(called, false)
})

test('completeJson 响应非 2xx 时抛错', async () => {
  await assert.rejects(() => (completeJson as any)('P', { env: { GLM_API_KEY: 'k' }, fetch: async () => jsonResponse({ error: 'x' }, { status: 429 }) } as any), /HTTP 429/)
})

const job = { id: 'job-1', sourceUrl: 'https://example.com/article', sourceTitle: 'Sample', sourceDate: '2026-08-01', status: 'queued' }

function draftDeps(overrides: Record<string, unknown> = {}) {
  const steps: string[] = []
  return {
    getJob: overrides.getJob || (async () => job),
    setJobStatus: overrides.setJobStatus || (async (_id: string, status: string) => { steps.push(status) }),
    fetchSourceDocument: overrides.fetchSourceDocument || (async () => ({ body: '<p>Some truck market facts.</p>' })),
    extractFactPacket: overrides.extractFactPacket || ((html: string, item: any) => ({ sourceUrl: item.url, sourceTitle: item.title, sourceDate: item.date, facts: ['market fact'], quotedEntities: [], productHints: ['truck'] })),
    buildPrompt: overrides.buildPrompt || ((packet: any) => `prompt:${packet.facts[0]}`),
    completeJson: overrides.completeJson || (async () => ({ title: 'Sample Article', slug: 'sample-article', excerpt: 'An excerpt about truck market facts.', body: 'word '.repeat(301), seoTitle: 'How to Choose a Truck in 60 Characters', seoDescription: 'x '.repeat(120), keywords: ['truck'], relatedProductIds: ['/products/heavy-truck'] })),
    saveDraft: overrides.saveDraft || (async (_a: unknown, _j: string) => steps.push('draft')),
    steps,
  }
}

test('generateDraftFromJob 沿队列→处理→草稿执行完整管线', async () => {
  const deps = draftDeps()
  const result = await generateDraftFromJob('job-1', deps as any)

  assert.deepEqual(result, { status: 'draft' })
  assert.deepEqual(deps.steps, ['processing', 'draft'])
})

test('generateDraftFromJob 已处理的任务直接跳过', async () => {
  const deps = draftDeps({ getJob: async () => ({ ...job, status: 'published' }) })
  const result = await generateDraftFromJob('job-1', deps as any)
  assert.deepEqual(result, { status: 'published', skipped: true })
  assert.deepEqual(deps.steps, [])
})

test('generateDraftFromJob 生成失败时标记任务为 failed', async () => {
  const statusCalls: any[] = []
  const deps = draftDeps({
    completeJson: async () => { throw new Error('LLM error') },
    setJobStatus: async (_id: string, status: string, meta?: any) => { statusCalls.push({ status, ...meta }) },
  })
  const result: any = await generateDraftFromJob('job-1', deps as any)

  assert.deepEqual(result.update, { status: 'failed', errorStage: 'generate', errorMessage: 'LLM error' })
  assert.ok(statusCalls.some((s) => s.status === 'failed' && s.errorStage === 'generate'))
})

test('generateDraftFromJob 提取/抓取失败时标记 failed(extract)', async () => {
  const deps = draftDeps({ fetchSourceDocument: async () => { throw new Error('fetch fail') } })
  const result: any = await generateDraftFromJob('job-1', deps as any)
  assert.deepEqual(result.update.errorStage, 'extract')
})