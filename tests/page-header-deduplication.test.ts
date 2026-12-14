import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'

const readPage = (path: string) => readFileSync(new URL(path, import.meta.url), 'utf8')
const countOccurrences = (source: string, value: string) => source.split(value).length - 1

test('public page headers are rendered once per page', () => {
  const contactPage = readPage('../pages/contact.tsx')
  const newsPage = readPage('../pages/news/index.tsx')
  const defaults = readPage('../lib/content/static-page-data.ts')

  // contact hero 默认内容迁移到 static-page-data，页面内通过 staticPageDefaults 单次引用
  assert.equal(countOccurrences(defaults, 'Prepare a clear truck or parts RFQ.'), 1)
  assert.equal(countOccurrences(newsPage, 'News and practical procurement guidance'), 1)
  assert.match(contactPage, /<PageHero/)
  assert.match(contactPage, /staticPageDefaults\.contact\.hero/)
  assert.match(newsPage, /banner-news\.webp/)
})
