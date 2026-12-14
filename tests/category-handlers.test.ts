import test from 'node:test'
import assert from 'node:assert/strict'
import { createCategoryHandler } from '../pages/api/admin/categories/[id]'

function createResponse() {
  return {
    statusCode: 200,
    body: undefined as unknown,
    status(code: number) { this.statusCode = code; return this },
    json(body: unknown) { this.body = body; return this },
    async revalidate() {},
  }
}

test('分类处理器拒绝未认证请求且不访问数据库', async () => {
  let hits = 0
  const handler = createCategoryHandler({
    getAdminSession: () => null,
    prisma: { category: { findUnique: async () => { hits++; return {} } } },
    afterContentMutation: async () => {},
  })
  const response = createResponse()
  await handler({ method: 'DELETE', query: { id: 'heavy-truck' }, headers: {} } as any, response as any)
  assert.equal(response.statusCode, 401)
  assert.deepEqual(response.body, { error: 'Unauthorized' })
  assert.equal(hits, 0)
})

test('分类 GET 返回单个分类及其子分类', async () => {
  const handler = createCategoryHandler({
    getAdminSession: () => ({ id: 'admin' }),
    prisma: { category: { findUnique: async () => ({ id: 'heavy-truck', name: 'Heavy Truck', subcategories: [{ id: 'heavy-truck:dump-truck', name: 'Dump', sortOrder: 0 }] }) } },
    afterContentMutation: async () => {},
  })
  const response = createResponse()
  await handler({ method: 'GET', query: { id: 'heavy-truck' }, headers: {} } as any, response as any)
  assert.equal(response.statusCode, 200)
  assert.equal((response.body as any).category.subcategories[0].name, 'Dump')
})

test('分类 PUT 更新分类并触发公开路径刷新', async () => {
  const writes: any[] = []
  const refreshed: string[][] = []
  const handler = createCategoryHandler({
    getAdminSession: () => ({ id: 'admin' }),
    prisma: {
      category: {
        findUnique: async () => ({ id: 'heavy-truck' }),
        update: async (args: any) => { writes.push(args); return { id: 'heavy-truck', name: args.data.name } },
      },
    },
    afterContentMutation: async (_res, paths) => { refreshed.push(paths) },
  })
  const response = createResponse()
  await handler({ method: 'PUT', query: { id: 'heavy-truck' }, headers: {}, body: { name: 'Heavy Duty Trucks', sortOrder: 1 } } as any, response as any)
  assert.equal(response.statusCode, 200)
  assert.equal(writes[0].data.name, 'Heavy Duty Trucks')
  assert.ok(refreshed[0].includes('/products'))
})

test('分类 DELETE 在有产品关联时拒绝删除', async () => {
  let deleted = 0
  const handler = createCategoryHandler({
    getAdminSession: () => ({ id: 'admin' }),
    prisma: {
      product: { count: async () => 5 },
      category: { delete: async () => { deleted++; return {} } },
    },
    afterContentMutation: async () => {},
  })
  const response = createResponse()
  await handler({ method: 'DELETE', query: { id: 'heavy-truck' }, headers: {} } as any, response as any)
  assert.equal(response.statusCode, 409)
  assert.equal(deleted, 0)
})

test('分类 DELETE 无产品关联时删除并触发刷新', async () => {
  const refreshed: string[][] = []
  const handler = createCategoryHandler({
    getAdminSession: () => ({ id: 'admin' }),
    prisma: {
      product: { count: async () => 0 },
      category: { delete: async () => ({ id: 'empty-cat' }) },
    },
    afterContentMutation: async (_res, paths) => { refreshed.push(paths) },
  })
  const response = createResponse()
  await handler({ method: 'DELETE', query: { id: 'empty-cat' }, headers: {} } as any, response as any)
  assert.equal(response.statusCode, 200)
  assert.deepEqual(response.body, { success: true, deleted: true, id: 'empty-cat' })
  assert.ok(refreshed[0].includes('/products'))
})