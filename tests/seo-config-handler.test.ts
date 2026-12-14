import assert from 'node:assert/strict'
import test from 'node:test'
import { createSeoConfigHandler } from '../pages/api/admin/seo/config'
import { resetSeoConfigCache } from '../lib/seo/config'

const makeRes = () => {
  const res: any = { statusCode: 0, status(code: number) { this.statusCode = code; return this }, json(payload: any) { this.payload = payload; return this } }
  return res
}

test('SEO config GET 合并 DB 值，PUT 落库并全量触发重生成', async () => {
  resetSeoConfigCache()
  const saved: any[] = []
  const revalidated: string[] = []
  const prisma = {
    setting: {
      findMany: async () => [{ key: 'seo_site_name', value: 'MY SITE' }],
      upsert: async ({ where, create, update }: any) => { saved.push({ where, create, update }); return {} },
    },
  }
  const handler = createSeoConfigHandler({
    getAdminSession: () => ({ id: 'admin' }),
    prisma: prisma as any,
    afterContentMutation: (async (_res: any, paths: string[]) => { revalidated.push(...paths) }) as any,
    getAllPublicPaths: async () => ['/', '/news', '/products/heavy-truck'],
  })

  const res1 = makeRes()
  await handler({ method: 'GET', headers: {}, cookies: {} } as any, res1)
  assert.equal(res1.statusCode, 200)
  assert.equal(res1.payload.config.siteName, 'MY SITE')

  const res2 = makeRes()
  await handler({ method: 'PUT', body: { siteName: 'CHANGED', siteUrl: 'https://x.com' }, headers: {}, cookies: {} } as any, res2)
  assert.equal(res2.statusCode, 200)
  assert.equal(res2.payload.config.siteName, 'CHANGED')
  assert.equal(res2.payload.config.siteUrl, 'https://x.com')
  assert.equal(saved.length, 2)
  assert.deepEqual(revalidated, ['/', '/news', '/products/heavy-truck'])
  resetSeoConfigCache()
})
