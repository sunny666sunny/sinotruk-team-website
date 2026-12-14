import test from 'node:test'
import assert from 'node:assert/strict'

import { createProductCollectionHandler } from '../pages/api/admin/products/index'
import { createPartCollectionHandler } from '../pages/api/admin/parts/index'
import { createCategoryCollectionHandler } from '../pages/api/admin/categories/index'

function createResponse() {
  return {
    statusCode: 200,
    body: undefined as unknown,
    status(code: number) { this.statusCode = code; return this },
    json(body: unknown) { this.body = body; return this },
    async revalidate() {},
  }
}

test('产品集合 GET 拒绝未认证请求且不访问数据库', async () => {
  let hits = 0
  const handler = createProductCollectionHandler({
    getAdminSession: () => null,
    prisma: { product: { findMany: async () => { hits++; return [] }, count: async () => { hits++; return 0 } } },
    afterContentMutation: async () => {},
  })
  const response = createResponse()

  await handler({ method: 'GET', query: {}, headers: {} } as any, response as any)

  assert.equal(response.statusCode, 401)
  assert.equal(hits, 0)
})

test('产品集合 GET 支持分页/搜索/分类筛选并返回 totalPages', async () => {
  const calls: any[] = []
  const product = { id: 'truck-1', name: 'Dump Truck', categoryId: 'heavy-truck', subcategoryId: 'heavy-truck:dump-truck', description: '', image: '', isActive: true, sortOrder: 0, category: { name: 'Heavy Truck' }, subcategory: { name: 'Dump' } }
  const handler = createProductCollectionHandler({
    getAdminSession: () => ({ id: 'admin', username: 'admin' }),
    prisma: {
      product: {
        findMany: async (args: any) => { calls.push({ kind: 'findMany', args }); return [product] },
        count: async (args: any) => { calls.push({ kind: 'count', args }); return 21 },
      },
    },
    afterContentMutation: async () => {},
  })
  const response = createResponse()

  await handler({ method: 'GET', query: { page: '2', limit: '10', category: 'heavy-truck', search: 'dump' }, headers: {} } as any, response as any)

  assert.equal(response.statusCode, 200)
  assert.equal((response.body as any).products.length, 1)
  assert.equal((response.body as any).totalPages, 3)
  const findMany = calls.find((c) => c.kind === 'findMany').args
  const count = calls.find((c) => c.kind === 'count').args
  assert.equal(findMany.skip, 10)
  assert.equal(findMany.take, 10)
  assert.equal(findMany.where.categoryId, 'heavy-truck')
  assert.ok(findMany.where.OR)
  assert.equal(count.where.categoryId, 'heavy-truck')
})

test('产品集合 POST 创建产品并刷新公开路径', async () => {
  const refreshed: string[][] = []
  const handler = createProductCollectionHandler({
    getAdminSession: () => ({ id: 'admin', username: 'admin' }),
    prisma: { product: { create: async (args: any) => args.data } },
    afterContentMutation: async (_response, paths) => { refreshed.push(paths) },
    productPublicPath: (_category, _subcategory, id) => `/products/heavy-truck/dump-truck/${id}`,
  })
  const response = createResponse()

  await handler({
    method: 'POST', query: {}, headers: {},
    body: { id: 'truck-2', name: 'New Truck', categoryId: 'heavy-truck', subcategoryId: 'heavy-truck:dump-truck', description: 'desc', image: '/img.png' },
  } as any, response as any)

  assert.equal(response.statusCode, 200)
  assert.equal((response.body as any).product.id, 'truck-2')
  assert.ok(refreshed[0].some((p) => p.startsWith('/products/')))
})

test('配件集合 GET 返回分页结果', async () => {
  const handler = createPartCollectionHandler({
    getAdminSession: () => ({ id: 'admin', username: 'admin' }),
    prisma: {
      part: {
        findMany: async () => [{ id: 'p1', name: 'Piston', partNumber: 'PN-1', category: 'engine', description: '', image: '', isActive: true, sortOrder: 0 }],
        count: async () => 1,
      },
    },
    afterContentMutation: async () => {},
  })
  const response = createResponse()

  await handler({ method: 'GET', query: { page: '1', limit: '50' }, headers: {} } as any, response as any)

  assert.equal(response.statusCode, 200)
  assert.equal((response.body as any).parts[0].name, 'Piston')
  assert.equal((response.body as any).totalPages, 1)
})

test('分类 GET 返回含子分类的列表', async () => {
  const handler = createCategoryCollectionHandler({
    getAdminSession: () => ({ id: 'admin', username: 'admin' }),
    prisma: {
      category: {
        findMany: async () => [{ id: 'heavy-truck', name: 'Heavy Truck', sortOrder: 0, subcategories: [{ id: 'heavy-truck:dump-truck', name: 'Dump', sortOrder: 0 }] }],
      },
    },
  })
  const response = createResponse()

  await handler({ method: 'GET', query: {}, headers: {} } as any, response as any)

  assert.equal(response.statusCode, 200)
  assert.equal((response.body as any).categories[0].id, 'heavy-truck')
  assert.equal((response.body as any).categories[0].subcategories[0].name, 'Dump')
})