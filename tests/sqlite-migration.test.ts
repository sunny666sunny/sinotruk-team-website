import assert from 'node:assert/strict'
import test from 'node:test'

import { MIGRATION_TABLES, normalizeSqliteRow } from '../scripts/sqlite-migration-data.mjs'

test('SQLite migration normalizes booleans and timestamps for PostgreSQL', () => {
  const normalized = normalizeSqliteRow('Product', {
    id: 'truck-1',
    isActive: 1,
    createdAt: '2026-08-03T10:00:00.000Z',
    updatedAt: '2026-08-03T11:00:00.000Z',
  })

  assert.equal(normalized.isActive, true)
  assert.deepEqual(normalized.createdAt, new Date('2026-08-03T10:00:00.000Z'))
  assert.deepEqual(normalized.updatedAt, new Date('2026-08-03T11:00:00.000Z'))
})

test('SQLite migration preserves password hashes and migrates parent rows before children', () => {
  assert.deepEqual(normalizeSqliteRow('Admin', { id: 'admin-1', username: 'admin', password: '$2b$hash' }), {
    id: 'admin-1', username: 'admin', password: '$2b$hash',
  })
  assert.ok(MIGRATION_TABLES.indexOf('Category') < MIGRATION_TABLES.indexOf('Subcategory'))
  assert.ok(MIGRATION_TABLES.indexOf('Product') < MIGRATION_TABLES.indexOf('PerformanceItem'))
  assert.ok(MIGRATION_TABLES.indexOf('NewsSource') < MIGRATION_TABLES.indexOf('ContentJob'))
})
