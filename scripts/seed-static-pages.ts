import { prisma } from '../lib/db'
import { staticPageDefaults } from '../lib/content/static-page-data'
import { parsePageContent, serializePageContent } from '../lib/content/page-blocks'

/**
 * 将现有前端静态页的默认内容导入页面管理（PageContent 表），
 * 使其出现在后台「页面管理 → 内容页」列表中，便于在后台编辑替换。
 * 幂等：
 *  - 不存在的记录 -> 创建（hero + 正文区块）
 *  - 已存在但只有 hero、没有正文区块的记录 -> 补充默认正文区块
 *  - 已有正文区块的记录 -> 跳过（保留后台已做的修改）
 * SEO 元信息仍由 SeoMeta 管理。
 */
async function main() {
  let created = 0
  let updated = 0
  let skipped = 0
  for (const [id, defaults] of Object.entries(staticPageDefaults)) {
    const content = serializePageContent([{ type: 'hero', ...defaults.hero }, ...defaults.blocks])
    const existing = await prisma.pageContent.findUnique({ where: { id }, select: { id: true, content: true } })
    if (!existing) {
      await prisma.pageContent.create({ data: { id, title: defaults.hero.title, content, status: 'published' } })
      created++
      console.log(`Created: ${id}`)
      continue
    }
    const hasBody = parsePageContent(existing.content).some((block) => block.type !== 'hero')
    if (hasBody) {
      skipped++
      console.log(`Skip (has body content): ${id}`)
      continue
    }
    await prisma.pageContent.update({ where: { id }, data: { title: defaults.hero.title, content } })
    updated++
    console.log(`Filled content: ${id}`)
  }
  console.log(`Seed complete. Created ${created}, updated ${updated}, skipped ${skipped}.`)
}

main().finally(() => prisma.$disconnect())
