import assert from 'node:assert/strict';
import { access, readFile } from 'node:fs/promises';
import test from 'node:test';

const routes = [
  ['pages/about/who-we-are.tsx', 'Who We Are'],
  ['pages/about/our-journey.tsx', 'Our Journey'],
  ['pages/about/our-facilities.tsx', 'Our Facilities'],
] as const;

test('About 下拉的三个页面均有本地化图文内容', async () => {
  for (const [file, title] of routes) {
    const source = await readFile(new URL(`../${file}`, import.meta.url), 'utf8');
    assert.match(source, new RegExp(title));
    assert.match(source, /\/images\/reference\//);
  }

  await assert.rejects(access(new URL('../pages/about/social-responsibility.tsx', import.meta.url)));
});
