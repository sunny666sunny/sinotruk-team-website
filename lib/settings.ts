import { prisma } from '@/lib/db'

/** 读取后台系统设置中某 key 的值；不存在时返回 null。 */
export async function getSettingValue(key: string, db: { setting: any } = prisma): Promise<string | null> {
  const row = await db.setting.findUnique?.({ where: { key } })
  if (!row) return null
  return row.value || null
}