import test from 'node:test'
import assert from 'node:assert/strict'
import { createSettingsHandler } from '../pages/api/admin/settings'
import { createAccountHandler } from '../pages/api/admin/auth/account'
import { submitSettings } from '../pages/admin/settings'

function createResponse() {
  return {
    statusCode: 200,
    body: undefined as unknown,
    status(code: number) { this.statusCode = code; return this },
    json(body: unknown) { this.body = body; return this },
    async revalidate() {},
  }
}

test('设置 GET 拒绝未认证请求且不访问数据库', async () => {
  let hits = 0
  const handler = createSettingsHandler({
    getAdminSession: () => null,
    prisma: { setting: { findMany: async () => { hits++; return [] }, upsert: async () => { hits++; return {} } } },
    afterContentMutation: async () => {},
  })
  const response = createResponse()
  await handler({ method: 'GET', query: {}, headers: {} } as any, response as any)
  assert.equal(response.statusCode, 401)
  assert.equal(hits, 0)
})

test('设置 GET 返回全部设置', async () => {
  const handler = createSettingsHandler({
    getAdminSession: () => ({ id: 'admin' }),
    prisma: { setting: { findMany: async () => [{ key: 'phone', value: '+86' }, { key: 'email', value: 'a@example.com' }] } },
    afterContentMutation: async () => {},
  })
  const response = createResponse()
  await handler({ method: 'GET', query: {}, headers: {} } as any, response as any)
  assert.equal(response.statusCode, 200)
  assert.equal((response.body as any).settings.length, 2)
})

test('设置 PUT 批量 upsert 并刷新首页', async () => {
  const upserts: any[] = []
  const refreshed: string[][] = []
  const handler = createSettingsHandler({
    getAdminSession: () => ({ id: 'admin' }),
    prisma: {
      setting: {
        upsert: async (args: any) => { upserts.push(args); return { key: args.where.key } },
        findMany: async () => [{ key: 'phone', value: '+86 010' }],
      },
    },
    afterContentMutation: async (_res, paths) => { refreshed.push(paths) },
  })
  const response = createResponse()
  await handler({ method: 'PUT', query: {}, headers: {}, body: { settings: [{ key: 'phone', value: '+86 010' }, { key: 'email', value: 'b@example.com' }] } } as any, response as any)
  assert.equal(response.statusCode, 200)
  assert.equal(upserts.length, 2)
  assert.equal((response.body as any).settings[0].value, '+86 010')
  assert.ok(refreshed[0].includes('/'))
})

test('设置提交将非成功响应转换为可显示错误', async () => {
  await assert.rejects(
    submitSettings([{ key: 'site_name', value: 'SINOTRUK' }], async () => ({
      ok: false,
      status: 500,
      async json() { return { error: '保存失败' } },
    }) as Response),
    { message: '保存失败' },
  )
})

test('设置提交将网络异常继续抛出', async () => {
  const failure = new Error('网络错误，请稍后重试')
  await assert.rejects(
    submitSettings([], async () => { throw failure }),
    failure,
  )
})

test('账户修改要求当前密码并返回新令牌', async () => {
  const updates: any[] = []
  const handler = createAccountHandler({
    getAdminSession: () => ({ id: 'admin-1', username: 'old-admin' }),
    prisma: {
      admin: {
        findUnique: async () => ({ id: 'admin-1', username: 'old-admin', password: 'old-hash' }),
        findFirst: async () => null,
        update: async (args: any) => { updates.push(args); return { id: 'admin-1', username: args.data.username } },
      },
    },
    verifyPassword: () => true,
    hashPassword: (value: string) => `hash:${value}`,
    generateToken: (payload: any) => `token:${payload.username}`,
  })
  const response = createResponse()
  await handler({ method: 'PUT', query: {}, headers: {}, body: { currentPassword: 'old-password', username: 'new-admin', newPassword: 'new-password-123' } } as any, response as any)
  assert.equal(response.statusCode, 200)
  assert.equal(updates[0].data.username, 'new-admin')
  assert.equal(updates[0].data.password, 'hash:new-password-123')
  assert.equal((response.body as any).token, 'token:new-admin')
})

test('账户修改拒绝错误的当前密码与弱密码', async () => {
  const handler = createAccountHandler({
    getAdminSession: () => ({ id: 'admin-1', username: 'admin' }),
    prisma: { admin: { findUnique: async () => ({ id: 'admin-1', username: 'admin', password: 'old-hash' }), findFirst: async () => null, update: async () => ({}) } },
    verifyPassword: () => false,
  })
  const wrongPassword = createResponse()
  await handler({ method: 'PUT', query: {}, headers: {}, body: { currentPassword: 'wrong', newPassword: 'new-password-123' } } as any, wrongPassword as any)
  assert.equal(wrongPassword.statusCode, 401)

  const weakPassword = createResponse()
  await handler({ method: 'PUT', query: {}, headers: {}, body: { currentPassword: 'old', newPassword: 'short' } } as any, weakPassword as any)
  assert.equal(weakPassword.statusCode, 400)
})