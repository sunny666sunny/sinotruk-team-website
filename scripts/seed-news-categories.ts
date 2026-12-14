import { prisma } from '../lib/db'
import { NEWS_CATEGORIES } from '../lib/content/news-presentation'

const DEFAULT_DESCRIPTIONS: Record<string, string> = {
  'Manufacturer News': 'Official announcements and updates from the manufacturer.',
  'Brand News': 'Brand-level news covering product families and brand activity.',
  'Industry Insights': 'Market, regulation and transport-industry analysis.',
  'Procurement Guides': 'Practical buying guidance for commercial trucks and parts.',
}

async function main() {
  let upserted = 0
  for (let i = 0; i < NEWS_CATEGORIES.length; i += 1) {
    const name = NEWS_CATEGORIES[i]
    const existing = await prisma.newsCategory.findUnique({ where: { name }, select: { id: true } })
    if (existing) continue
    await prisma.newsCategory.create({
      data: { name, description: DEFAULT_DESCRIPTIONS[name] ?? null, sortOrder: i },
    })
    upserted += 1
  }
  console.log(`News categories seed complete. Upserted ${upserted}.`)
}

main().finally(() => prisma.$disconnect())
