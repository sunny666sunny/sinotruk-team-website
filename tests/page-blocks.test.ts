import test from 'node:test'
import assert from 'node:assert/strict'
import { emptyBlock, parsePageContent, serializePageContent, blockTypes } from '../lib/content/page-blocks'

test('emptyBlock 返回各类型空区块且可再次序列化', () => {
  for (const type of blockTypes) {
    const block = emptyBlock(type)
    assert.equal(block.type, type)
  }
  assert.equal(emptyBlock('cta').buttonText, 'Request a Quote')
  assert.deepEqual(emptyBlock('list').items, [])
})

test('serializePageContent / parsePageContent 往返一致', () => {
  const blocks = [
    emptyBlock('hero'),
    { type: 'heading', text: 'Chapter' },
    { type: 'paragraph', text: 'Body copy.' },
    { type: 'list', items: ['a', 'b'] },
  ]
  const parsed = parsePageContent(serializePageContent(blocks))
  assert.equal(parsed.length, 4)
  assert.equal(parsed[1].type, 'heading')
  assert.deepEqual(parsed[3], { type: 'list', items: ['a', 'b'] })
})

test('parsePageContent 忽略非法区块并兼容旧数据', () => {
  assert.deepEqual(parsePageContent('{}'), [])
  assert.deepEqual(parsePageContent('not-json'), [])
  const parsed = parsePageContent(JSON.stringify({ blocks: [{ type: 'paragraph', text: 'ok' }, { type: 'unknown', text: 'bad' }, 'string'] }))
  assert.equal(parsed.length, 1)
  assert.equal(parsed[0].type, 'paragraph')
})
