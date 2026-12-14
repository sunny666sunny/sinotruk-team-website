import assert from 'node:assert/strict'
import test from 'node:test'

import { requirePostgresUrl, resolveMigrationUrl } from '../lib/database/config'

test('requirePostgresUrl accepts Supabase PostgreSQL connection strings', () => {
  const url = 'postgresql://prisma.example:secret@pooler.example.com:5432/postgres?sslmode=require'

  assert.equal(requirePostgresUrl(url), url)
})

test('requirePostgresUrl rejects missing and local SQLite database URLs', () => {
  assert.throws(() => requirePostgresUrl(undefined), /DATABASE_URL must be configured/)
  assert.throws(() => requirePostgresUrl('file:admin.db'), /PostgreSQL connection string/)
})

test('resolveMigrationUrl prefers a direct database URL when one is configured', () => {
  assert.equal(resolveMigrationUrl({ DATABASE_URL: 'postgresql://pooler', DIRECT_URL: 'postgresql://direct' }), 'postgresql://direct')
  assert.equal(resolveMigrationUrl({ DATABASE_URL: 'postgresql://pooler' }), 'postgresql://pooler')
})
