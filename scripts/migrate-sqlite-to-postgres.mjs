import { createClient } from '@libsql/client'
import { PrismaPg } from '@prisma/adapter-pg'
import { PrismaClient } from '@prisma/client'

import { MIGRATION_TABLES, PRISMA_MODEL_BY_TABLE, normalizeSqliteRow } from './sqlite-migration-data.mjs'

const sourceUrl = process.env.SQLITE_SOURCE_URL || 'file:admin.db'
const targetUrl = process.env.DATABASE_URL
if (!targetUrl?.startsWith('postgres')) throw new Error('DATABASE_URL must point to PostgreSQL')

const source = createClient({ url: sourceUrl })
const target = new PrismaClient({ adapter: new PrismaPg({ connectionString: targetUrl }) })

try {
  for (const table of MIGRATION_TABLES) {
    const result = await source.execute(`SELECT * FROM "${table}"`)
    const rows = result.rows.map((row) => normalizeSqliteRow(table, row))
    if (rows.length > 0) {
      const model = target[PRISMA_MODEL_BY_TABLE[table]]
      await model.createMany({ data: rows, skipDuplicates: true })
    }
    process.stdout.write(`${table}: ${rows.length}\n`)
  }
} finally {
  source.close()
  await target.$disconnect()
}
