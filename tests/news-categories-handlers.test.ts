import assert from 'node:assert/strict'
import test from 'node:test'
import { createNewsCategoryHandler } from '../pages/api/admin/news-categories'

function createResponse() {
  let statusCode = 200
  let body: unknown = null
  return {
    status(code: number) { statusCode = code; return this },
    json(value: unknown) { body = value; return this },
    get statusCode() { return statusCode },
    get body() { return body },
  }
}

const categoryRow = { id: 'c1', name: 'Procurement Guides', description: 'Buying guides', sortOrder: 0, isActive: true }

test('新闻分类 GET 返回分类列表及文章数', async () => {
  const handler = createNewsCategoryHandler({
    getAdminSession: () => ({ id: 'admin' }),
    prisma: {
      newsCategory: { findMany: async () => [categoryRow] },
      news: { groupBy: async () => [{ category: 'Procurement Guides', _count: { _all: 7 } }] },
    },
    afterContentMutation: async () => {},
  })
  const response = createResponse()
  await handler({ method: 'GET', query: {}, headers: {} } as any, response as any)
  assert.equal(response.statusCode, 200)
  assert.equal((response.body as any).categories.length, 1)
  assert.equal((response.body as any).categories[0].newsCount, 7)
})

test('新闻分类 POST 创建分类并刷新 /news', async () => {
  const refreshed: string[][] = []
  const handler = createNewsCategoryHandler({
    getAdminSession: () => ({ id: 'admin' }),
    prisma: {
      newsCategory: {
        findUnique: async () => null,
        create: async (args: any) => ({ id: 'c2', ...args.data }),
      },
    },
    afterContentMutation: async (_res, paths) => { refreshed.push(paths) },
  })
  const response = createResponse()
  await handler({ method: 'POST', query: {}, headers: {}, body: { name: '  Factory Update  ' } } as any, response as any)
  assert.equal(response.statusCode, 200)
  assert.equal((response.body as any).category.name, 'Factory Update')
  assert.deepEqual(refreshed[0], ['/news'])
})

test('新闻分类 POST 拒绝空名称与重名分类', async () => {
  const handler = createNewsCategoryHandler({
    getAdminSession: () => ({ id: 'admin' }),
    prisma: { newsCategory: { findUnique: async () => categoryRow, create: async () => categoryRow } },
    afterContentMutation: async () => {},
  })
  const empty = createResponse()
  await handler({ method: 'POST', query: {}, headers: {}, body: { name: '   ' } } as any, empty as any)
  assert.equal(empty.statusCode, 400)

  const dup = createResponse()
  await handler({ method: 'POST', query: {}, headers: {}, body: { name: 'Procurement Guides' } } as any, dup as any)
  assert.equal(dup.statusCode, 409)
})

test('新闻分类 PUT 重命名时同步更新新闻分类值', async () => {
  const updates: any[] = []
  const handler = createNewsCategoryHandler({
    getAdminSession: () => ({ id: 'admin' }),
    prisma: {
      newsCategory: {
        findUnique: async (args: any) => args.where.name ? null : categoryRow,
        update: async (args: any) => ({ ...categoryRow, ...args.data }),
      },
      news: { updateMany: async (args: any) => { updates.push(args); return { count: 7 } } },
    },
    afterContentMutation: async () => {},
  })
  const response = createResponse()
  await handler({ method: 'PUT', query: { id: 'c1' }, headers: {}, body: { name: 'Procurement Guides 2026', description: '' } } as any, response as any)
  assert.equal(response.statusCode, 200)
  assert.equal((response.body as any).category.name, 'Procurement Guides 2026')
  assert.deepEqual(updates[0].data, { category: 'Procurement Guides 2026' })
})

test('新闻分类 DELETE 有新闻时拒绝删除，空分类可删除', async () => {
  const deletes: string[] = []
  const handler = createNewsCategoryHandler({
    getAdminSession: () => ({ id: 'admin' }),
    prisma: {
      newsCategory: {
        findUnique: async (args: any) => args.where.id === 'c-empty' ? { ...categoryRow, id: 'c-empty', name: 'Empty Category' } : categoryRow,
        delete: async (args: any) => { deletes.push(args.where.id); return categoryRow },
      },
      news: {
        count: async (args: any) => args.where.category === 'Procurement Guides' ? 7 : 0,
      },
    },
    afterContentMutation: async () => {},
  })
  const blocked = createResponse()
  await handler({ method: 'DELETE', query: { id: 'c1' }, headers: {} } as any, blocked as any)
  assert.equal(blocked.statusCode, 400)
  assert.equal(deletes.length, 0)

  const ok = createResponse()
  await handler({ method: 'DELETE', query: { id: 'c-empty' }, headers: {} } as any, ok as any)
  assert.equal(ok.statusCode, 200)
  assert.deepEqual(deletes, ['c-empty'])
})

test('新闻分类处理器拒绝未认证请求', async () => {
  let calls = 0
  const handler = createNewsCategoryHandler({
    getAdminSession: () => null,
    prisma: new Proxy({}, { get: () => async () => { calls += 1 } }),
    afterContentMutation: async () => {},
  })
  const response = createResponse()
  await handler({ method: 'GET', query: {}, headers: {} } as any, response as any)
  assert.equal(response.statusCode, 401)
  assert.equal(calls, 0)
})
