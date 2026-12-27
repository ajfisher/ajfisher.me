import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

import { createMarkdownProcessor } from '@astrojs/markdown-remark';
import rehypeRaw from 'rehype-raw';

import { galleryNavigation } from '../src/lib/gallery-controller.mjs';
import remarkGallery from '../src/lib/remark-gallery.mjs';

const processor = await createMarkdownProcessor({
  remarkPlugins: [remarkGallery],
  rehypePlugins: [rehypeRaw],
  syntaxHighlight: false,
});

const flat = `[gallery]

- ![Red](red.jpg) *First* and [second](/two)
- ![Blue](blue.jpg)

  Another caption.

[/gallery]`;

const grouped = `[gallery navigation=groups]

- Light
  - ![LED](led.jpg)
  - ![Lamp](lamp.jpg)
- Books
  - ![Book](book.jpg)

[/gallery]`;

test('a roll preserves alt text, caption formatting and image sizing', async () => {
  const { code, metadata } = await processor.render(flat);
  assert.equal(metadata.frontmatter.hasGallery, true);
  assert.match(code, /data-navigation="images"/);
  assert.match(code, /alt="Red"/);
  assert.match(code, /<em>First<\/em> and <a href="\/two">second<\/a>/);
  assert.match(code, /<figcaption><p>Another caption\.<\/p><\/figcaption>/);
  assert.match(code, /width="720"/);
  assert.match(code, /width="144"/);
  assert.doesNotMatch(code, /gallery-covers/);
});

test('grouped and flat galleries have independent controls', async () => {
  const { code } = await processor.render(grouped + '\n\n' + flat);
  assert.match(code, /data-navigation="groups"/);
  assert.match(code, /data-gallery-set="Light"/);
  assert.match(code, /aria-label="Image gallery 2"/);
  assert.match(code, /aria-label="Next group"/);
  assert.match(code, /aria-label="Next image"/);
  assert.equal(code.match(/class="gallery-covers"/g).length, 1);
  assert.equal(code.match(/class="gallery-thumbs"/g).length, 2);
  assert.equal(code.match(/<figure>/g).length, 5);
});

test('one image needs no controls; one group navigates images', async () => {
  const { code } = await processor.render('[gallery]\n\n- ![One](1.jpg)\n\n[/gallery]');
  assert.match(code, /<figure>/);
  assert.doesNotMatch(code, /<button/);
  const one = grouped.split('- Books')[0] + '\n[/gallery]';
  const { code: roll } = await processor.render(one);
  assert.match(roll, /data-navigation="images"/);
  assert.doesNotMatch(roll, /gallery-covers/);
});

test('invalid blocks leave the Markdown and page assets alone', async () => {
  for (const invalid of [
    flat.replace('[/gallery]', ''),
    flat.replace('[gallery]', '[gallery navigation=random]'),
    flat.replace('- ![Red]', '1. ![Red]'),
    flat.replace('![Red]', '![]'),
    flat.replace(' *First*', ' ![More](3.jpg)'),
    grouped.replace('- Books', '- ![Books](books.jpg)'),
    grouped.replace('  - ![Book](book.jpg)', '  - ordinary text'),
    '[gallery]\n\nnot a list\n\n[/gallery]',
  ]) {
    const { code, metadata } = await processor.render(invalid);
    assert.match(code, /\[gallery/);
    assert.doesNotMatch(code, /<section/);
    assert.equal(metadata.frontmatter.hasGallery, undefined);
  }
});

test('documented examples work with local images in both modes', async () => {
  const docs = await readFile(new URL('../README.md', import.meta.url), 'utf8');
  const examples = [...docs.matchAll(/```md\n(\[gallery[^]*?\[\/gallery\])\n```/g)];
  const [roll, groups] = examples.map(match => match[1]);
  const images = groups.replace('navigation=groups', 'navigation=images');
  const input = [roll, groups, images].join('\n\n');
  const fileURL = new URL('../../content/text/posts/example.md', import.meta.url);
  const { code, metadata } = await processor.render(input, { fileURL });
  assert.equal(code.match(/<figure>/g).length, 8);
  assert.equal(code.match(/class="gallery-controls"/g).length, 3);
  assert.equal(code.match(/data-navigation="images"/g).length, 2);
  assert.equal(code.match(/data-navigation="groups"/g).length, 1);
  assert.equal(new Set(metadata.localImagePaths).size, 3);
  assert.doesNotMatch(code, /\[\/?gallery/);
});

test('image steps cross boundaries sequentially in both directions', () => {
  const nav = galleryNavigation([2, 1, 3], 'images');
  const end = { group: 2, photo: 2, current: 6, total: 6 };
  assert.deepEqual(nav.step(-1), end);
  assert.deepEqual(nav.step(1), { group: 0, photo: 0, current: 1, total: 6 });
  assert.equal(nav.select(2).photo, 2);
  assert.equal(nav.select(1).current, 3);
  assert.equal(nav.step(1).photo, 0);
  assert.equal(nav.step(-1).current, 3);
  assert.equal(nav.step(-1).photo, 1);
  const roll = galleryNavigation([9], 'images');
  assert.equal(roll.step(-1).current, 9);
  assert.equal(roll.step(1).current, 1);
});

test('group steps restore each selection and count groups, not photos', () => {
  const nav = galleryNavigation([4, 2, 1], 'groups');
  const light = nav.select(0, 3);
  assert.deepEqual(light, { group: 0, photo: 3, current: 1, total: 3 });
  assert.equal(nav.step(1).current, 2);
  const robots = nav.select(1, 1);
  assert.deepEqual(nav.step(-1), light);
  assert.equal(nav.step(-1).current, 3);
  assert.deepEqual(nav.step(-1), robots);
  assert.deepEqual(nav.step(1), { group: 2, photo: 0, current: 3, total: 3 });
  assert.deepEqual(nav.step(1), light);
});
