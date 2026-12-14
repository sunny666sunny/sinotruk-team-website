import test from 'node:test'
import assert from 'node:assert/strict'
import { createSeoMetaHandler } from '../pages/api/admin/seo-meta'

function createResponse() {
  return {
    statusCode: 200,
    body: undefined as unknown,
    status(code: number) { this.statusCode = code; return this },
    json(body: unknown) { this.body = body; return this },
    async revalidate() {},
  }
}

test('SEO 元信息 GET 拒绝未认证请求且不访问数据库', async () => {
  let hits = 0
  const handler = createSeoMetaHandler({
    getAdminSession: () => null,
    prisma: { seoMeta: { findMany: async () => { hits++; return [] } } },
    afterContentMutation: async () => {},
  })
  const response = createResponse()
  await handler({ method: 'GET', query: {}, headers: {} } as any, response as any)
  assert.equal(response.statusCode, 401)
  assert.equal(hits, 0)
})

test('SEO 元信息 PUT 保存并刷新 '/' 与目标路径', async () => {
  const refreshed: string[][] = []
  const upserted: any[] = []
  const handler = createSeoMetaHandler({
    getAdminSession: () => ({ id: 'admin' }),
    prisma: { seoMeta: { upsert: async (args: any) => { upserted.push(args); return { path: args.create.path, title: args.create.title } } } },
    afterContentMutation: async (_res, paths) => { refreshed.push(paths) },
  })
  const response = createResponse()
  await handler({ method: 'PUT', query: {}, headers: {}, body: { path: '/about', title: 'About | SINOTRUK TEAM', description: 'About description' } } as any, response as any)
  assert.equal(response.statusCode, 200)
  assert.equal((response.body as any).meta.path, '/about')
  assert.equal(upserted[0].where.path, '/about')
  assert.deepEqual(refreshed[0], ['/', '/about'])
})

test('SEO 元信息 PUT 缺少必填字段返回 400', async () => {
  const handler = createSeoMetaHandler({
    getAdminSession: () => ({ id: 'admin' }),
    prisma: { seoMeta: { upsert: async () => ({}) } },
    afterContentMutation: async () => {},
  })
  const response = createResponse()
  await handler({ method: 'PUT', query: {}, headers: {}, body: { path: '/x' } } as any, response as any)
  assert.equal(response.statusCode, 400)
})

test('SEO 元信息 DELETE 删除不存在的配置返回 404', async () => {
  const handler = createSeoMetaHandler({
    getAdminSession: () => ({ id: 'admin' }),
    prisma: { seoMeta: { findUnique: async () => null } },
    afterContentMutation: async () => {},
  })
  const response = createResponse()
  await handler({ method: 'DELETE', query: { path: '/about' }, headers: {} } as any, response as any)
  assert.equal(response.statusCode, 404)
})
