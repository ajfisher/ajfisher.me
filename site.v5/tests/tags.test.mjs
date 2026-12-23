import assert from 'node:assert/strict';
import test from 'node:test';
import { tagLinks } from '../src/lib/tags.mjs';

const posts = [
  { tags: [{ name: 'Web', slug: 'web' }] },
  { tags: [{ name: 'open source', slug: 'open-source' }] },
];

test('article and resource tags share links and keep first-seen order', () => {
  const tags = Object.freeze([
    ' Open Source ', { name: 'web', slug: 'web' }, 'open-source', 'WEB',
  ]);
  assert.deepEqual(tagLinks(tags, posts), [
    { name: 'Open Source', href: '/tagged/open-source/' },
    { name: 'web', href: '/tagged/web/' },
  ]);
});

test('a topic becomes a link only once a post provides its archive', () => {
  const tags = ['thinking', 'web'];
  assert.deepEqual(tagLinks(tags, posts), [
    { name: 'thinking', href: null },
    { name: 'web', href: '/tagged/web/' },
  ]);
  const added = { tags: [{ name: 'thinking', slug: 'thinking' }] };
  assert.equal(tagLinks(tags, [...posts, added])[0].href, '/tagged/thinking/');
  assert.deepEqual(tagLinks([' ', ''], posts), []);
});
