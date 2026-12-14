import test from 'node:test'
import assert from 'node:assert/strict'
import { createInquiryDetailHandler } from '../pages/api/admin/inquiries/[id]'

function createResponse() {
  return {
    statusCode: 200,
    body: undefined as unknown,
    status(code: number) { this.statusCode = code; return this },
    json(body: unknown) { this.body = body; return this },
  }
}

function session() { return () => ({ id: 'admin' }) }

test('询盘详情拒绝未认证请求', async () => {
  const handler = createInquiryDetailHandler({ getAdminSession: () => null, prisma: {} as any })
  const response = createResponse()
  await handler({ method: 'GET', query: { id: 'i1' }, headers: {} } as any, response as any)
  assert.equal(response.statusCode, 401)
})

test('询盘 GET 返回详情并解析 selectionPayload', async () => {
  const handler = createInquiryDetailHandler({ getAdminSession: session(), prisma: { inquiry: { findUnique: async () => ({ id: 'i1', name: 'Alice', selectionPayload: '["p1","p2"]' }) } } as any })
  const response = createResponse()
  await handler({ method: 'GET', query: { id: 'i1' }, headers: {} } as any, response as any)
  assert.equal(response.statusCode, 200)
  assert.deepEqual((response.body as any).inquiry.selectionPayload, ['p1', 'p2'])
})

test('询盘产品不存在时 GET 返回 404', async () => {
  const handler = createInquiryDetailHandler({ getAdminSession: session(), prisma: { inquiry: { findUnique: async () => null } } as any })
  const response = createResponse()
  await handler({ method: 'GET', query: { id: 'x' }, headers: {} } as any, response as any)
  assert.equal(response.statusCode, 404)
})

test('询盘 PATCH 更新状态与备注', async () => {
  let updateArgs: any
  const handler = createInquiryDetailHandler({ getAdminSession: session(), prisma: { inquiry: { update: async (args: any) => { updateArgs = args; return { id: 'i1', status: args.data.status, notes: args.data.notes, selectionPayload: '[]' } } } } as any })
  const response = createResponse()
  await handler({ method: 'PATCH', query: { id: 'i1' }, headers: {}, body: { status: 'processing', notes: '已电话联系' } } as any, response as any)
  assert.equal(response.statusCode, 200)
  assert.deepEqual(updateArgs, { where: { id: 'i1' }, data: { status: 'processing', notes: '已电话联系' } })
})

test('询盘 PATCH 拒绝非法状态值', async () => {
  const handler = createInquiryDetailHandler({ getAdminSession: session(), prisma: {} as any })
  const response = createResponse()
  await handler({ method: 'PATCH', query: { id: 'i1' }, headers: {}, body: { status: 'deleted' } } as any, response as any)
  assert.equal(response.statusCode, 400)
})

test('询盘 PATCH 无更新字段返回 400', async () => {
  const handler = createInquiryDetailHandler({ getAdminSession: session(), prisma: {} as any })
  const response = createResponse()
  await handler({ method: 'PATCH', query: { id: 'i1' }, headers: {}, body: {} } as any, response as any)
  assert.equal(response.statusCode, 400)
})

test('询盘 PATCH 标记已读', async () => {
  let updateArgs: any
  const handler = createInquiryDetailHandler({ getAdminSession: session(), prisma: { inquiry: { update: async (args: any) => { updateArgs = args; return { id: 'i1', isRead: true, selectionPayload: '[]' } } } } as any })
  const response = createResponse()
  await handler({ method: 'PATCH', query: { id: 'i1' }, headers: {}, body: { isRead: true } } as any, response as any)
  assert.equal(response.statusCode, 200)
  assert.deepEqual(updateArgs.data, { isRead: true })
})