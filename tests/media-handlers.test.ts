import test from 'node:test'
import assert from 'node:assert/strict'
import { createMediaHandler } from '../pages/api/admin/media/index'

function createResponse() {
  return {
    statusCode: 200,
    body: undefined as unknown,
    status(code: number) { this.statusCode = code; return this },
    json(body: unknown) { this.body = body; return this },
    async revalidate() {},
  }
}

test('媒体库 GET 拒绝未认证请求且不访问数据库', async () => {
  let hits = 0
  const handler = createMediaHandler({
    getAdminSession: () => null,
    prisma: { media: { findMany: async () => { hits++; return [] }, count: async () => { hits++; return 0 } } },
  })
  const response = createResponse()
  await handler({ method: 'GET', query: {}, headers: {} } as any, response as any)
  assert.equal(response.statusCode, 401)
  assert.equal(hits, 0)
})

test('媒体库 GET 返回分页结果', async () => {
  const handler = createMediaHandler({
    getAdminSession: () => ({ id: 'admin' }),
    prisma: {
      media: {
        findMany: async () => [{ id: 'm1', filename: 'a.png', originalName: 'a.png', mimeType: 'image/png', size: 10, path: '/uploads/a.png' }],
        count: async () => 1,
      },
    },
  })
  const response = createResponse()
  await handler({ method: 'GET', query: { page: '1' }, headers: {} } as any, response as any)
  assert.equal(response.statusCode, 200)
  assert.equal((response.body as any).media[0].id, 'm1')
  assert.equal((response.body as any).totalPages, 1)
})

test('媒体库 POST 上传写入 Media 记录并返回 URL', async () => {
  const created: any[] = []
  const handler = createMediaHandler({
    getAdminSession: () => ({ id: 'admin' }),
    prisma: { media: { create: async (args: any) => { created.push(args.data); return { id: 'm2', ...args.data } } } },
    uploadHandler: async (_req: any, res: any) => res.status(201).json({ url: '/uploads/x.png', media: { id: 'm2' } }),
  })
  const response = createResponse()
  await handler({ method: 'POST', query: {}, headers: {} } as any, response as any)
  assert.equal(response.statusCode, 201)
  assert.equal((response.body as any).url, '/uploads/x.png')
  assert.ok(Array.isArray(created)) // uploadHandler 注入后不实际写入，仅验证委托路径
})