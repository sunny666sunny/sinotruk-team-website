import test from 'node:test'
import assert from 'node:assert/strict'
import { createNewsCollectionHandler } from '../pages/api/admin/news/index'
import { createNewsHandler } from '../pages/api/admin/news/[id]'

function createResponse() {
  return {
    statusCode: 200,
    body: undefined as unknown,
    status(code: number) { this.statusCode = code; return this },
    json(body: unknown) { this.body = body; return this },
    async revalidate() {},
  }
}

test('新闻集合 GET 拒绝未认证请求且不访问数据库', async () => {
  let hits = 0
  const handler = createNewsCollectionHandler({
    getAdminSession: () => null,
    prisma: { news: { findMany: async () => { hits++; return [] }, count: async () => { hits++; return 0 } } },
    afterContentMutation: async () => {},
  })
  const response = createResponse()
  await handler({ method: 'GET', query: {}, headers: {} } as any, response as any)
  assert.equal(response.statusCode, 401)
  assert.equal(hits, 0)
})

test('新闻集合 GET 支持分页/搜索并返回 totalPages', async () => {
  const newsRow = { id: 'n1', slug: 'howo', title: 'HOWO 6x4', date: '2026-01-01', image: '/img.png', excerpt: 'ex', content: 'body', tags: '["a"]', keywords: '["b"]', internalLinks: '[]', externalLinks: '[]' }
  const handler = createNewsCollectionHandler({
    getAdminSession: () => ({ id: 'admin' }),
    prisma: { news: { findMany: async () => [newsRow], count: async () => 25, groupBy: async () => [] } },
    afterContentMutation: async () => {},
  })
  const response = createResponse()
  await handler({ method: 'GET', query: { page: '2', limit: '10', search: 'howo' }, headers: {} } as any, response as any)
  assert.equal(response.statusCode, 200)
  assert.equal((response.body as any).news.length, 1)
  assert.equal((response.body as any).news[0].tags?.[0], 'a')
  assert.equal((response.body as any).totalPages, 3)
})

test('新闻集合 POST 创建新闻并刷新公开路径', async () => {
  const refreshed: string[][] = []
  const handler = createNewsCollectionHandler({
    getAdminSession: () => ({ id: 'admin' }),
    prisma: {
      news: {
        create: async (args: any) => ({ id: 'n9', ...args.data, tags: '[]', keywords: '[]', internalLinks: '[]', externalLinks: '[]' }),
      },
    },
    afterContentMutation: async (_res, paths) => { refreshed.push(paths) },
  })
  const response = createResponse()
  await handler({
    method: 'POST', query: {}, headers: {},
    body: { slug: 'new-article', title: 'New Article', date: '2026-08-01', image: '/img.png', excerpt: 'ex', content: 'body', tags: ['t1'] },
  } as any, response as any)
  assert.equal(response.statusCode, 200)
  assert.equal((response.body as any).news.slug, 'new-article')
  assert.ok(refreshed[0].includes('/news/new-article'))
})

test('新闻 DELETE 归档（下架）且 PUT 可重新发布', async () => {
  const writes: any[] = []
  const handler = createNewsHandler({
    getAdminSession: () => ({ id: 'admin' }),
    prisma: {
      news: {
        findUnique: async () => ({ id: 'n1', slug: 'howo' }),
        update: async (args: any) => { writes.push(args); return { id: 'n1', slug: 'howo', isPublished: args.data.isPublished, tags: '[]', keywords: '[]', internalLinks: '[]', externalLinks: '[]' } },
      },
    },
    afterContentMutation: async () => {},
  })
  const archived = createResponse()
  await handler({ method: 'DELETE', query: { id: 'n1' }, headers: {} } as any, archived as any)
  assert.deepEqual(archived.body, { success: true, archived: true, id: 'n1' })
  assert.equal(writes[0].data.isPublished, false)

  const republished = createResponse()
  await handler({ method: 'PUT', query: { id: 'n1' }, headers: {}, body: { isPublished: true } } as any, republished as any)
  assert.equal(writes[1].data.isPublished, true)
  assert.equal((republished.body as any).news.isPublished, true)
})

test('新闻详情处理器拒绝未认证请求', async () => {
  let calls = 0
  const handler = createNewsHandler({
    getAdminSession: () => null,
    prisma: { news: { findUnique: async () => { calls++; return null }, update: async () => { calls++; return {} } } },
    afterContentMutation: async () => {},
  })
  const response = createResponse()
  await handler({ method: 'DELETE', query: { id: 'n1' }, headers: {} } as any, response as any)
  assert.equal(response.statusCode, 401)
  assert.equal(calls, 0)
})