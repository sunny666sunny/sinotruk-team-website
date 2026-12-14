import test from 'node:test'
import assert from 'node:assert/strict'
import { createPageCollectionHandler } from '../pages/api/admin/pages/index'
import { createPageHandler } from '../pages/api/admin/pages/[id]'

function createResponse() {
  return {
    statusCode: 200,
    body: undefined as unknown,
    status(code: number) { this.statusCode = code; return this },
    json(body: unknown) { this.body = body; return this },
    async revalidate() {},
  }
}

test('页面集合 GET 拒绝未认证请求且不访问数据库', async () => {
  let hits = 0
  const handler = createPageCollectionHandler({
    getAdminSession: () => null,
    prisma: { pageContent: { findMany: async () => { hits++; return [] }, count: async () => { hits++; return 0 } } },
    afterContentMutation: async () => {},
  })
  const response = createResponse()
  await handler({ method: 'GET', query: {}, headers: {} } as any, response as any)
  assert.equal(response.statusCode, 401)
  assert.equal(hits, 0)
})

test('页面集合 GET 返回分页结果', async () => {
  const handler = createPageCollectionHandler({
    getAdminSession: () => ({ id: 'admin' }),
    prisma: {
      pageContent: {
        findMany: async () => [{ id: 'about', title: 'About', content: '{}' }],
        count: async () => 1,
      },
    },
    afterContentMutation: async () => {},
  })
  const response = createResponse()
  await handler({ method: 'GET', query: { page: '1' }, headers: {} } as any, response as any)
  assert.equal(response.statusCode, 200)
  assert.equal((response.body as any).pages[0].id, 'about')
  assert.equal((response.body as any).totalPages, 1)
})

test('页面集合 POST 创建页面并刷新公开路径', async () => {
  const refreshed: string[][] = []
  const handler = createPageCollectionHandler({
    getAdminSession: () => ({ id: 'admin' }),
    prisma: { pageContent: { create: async (args: any) => args.data } },
    afterContentMutation: async (_res, paths) => { refreshed.push(paths) },
  })
  const response = createResponse()
  await handler({ method: 'POST', query: {}, headers: {}, body: { id: 'privacy', title: 'Privacy Policy', content: '{}' } } as any, response as any)
  assert.equal(response.statusCode, 200)
  assert.equal((response.body as any).page.id, 'privacy')
  assert.ok(refreshed[0].includes('/privacy'))
})

test('页面 PUT 更新并刷新公开路径', async () => {
  const refreshed: string[][] = []
  const handler = createPageHandler({
    getAdminSession: () => ({ id: 'admin' }),
    prisma: {
      pageContent: {
        findUnique: async () => ({ id: 'privacy' }),
        update: async (args: any) => ({ id: 'privacy', title: args.data.title, content: '{}' }),
      },
    },
    afterContentMutation: async (_res, paths) => { refreshed.push(paths) },
  })
  const response = createResponse()
  await handler({ method: 'PUT', query: { id: 'privacy' }, headers: {}, body: { title: 'Privacy Updated' } } as any, response as any)
  assert.equal(response.statusCode, 200)
  assert.equal((response.body as any).page.title, 'Privacy Updated')
  assert.ok(refreshed[0].includes('/privacy'))
})

test('页面 DELETE 删除并刷新公开路径', async () => {
  const refreshed: string[][] = []
  const handler = createPageHandler({
    getAdminSession: () => ({ id: 'admin' }),
    prisma: {
      pageContent: {
        findUnique: async () => ({ id: 'stale' }),
        delete: async () => ({ id: 'stale' }),
      },
    },
    afterContentMutation: async (_res, paths) => { refreshed.push(paths) },
  })
  const response = createResponse()
  await handler({ method: 'DELETE', query: { id: 'stale' }, headers: {} } as any, response as any)
  assert.equal(response.statusCode, 200)
  assert.deepEqual(response.body, { success: true, deleted: true, id: 'stale' })
  assert.ok(refreshed[0].includes('/stale'))
})