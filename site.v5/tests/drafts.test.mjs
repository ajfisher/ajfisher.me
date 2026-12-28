import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import { pathToFileURL } from 'node:url';

import { parseFrontmatter } from '@astrojs/markdown-remark';
import { glob } from 'astro/loaders';

import { draftSupport } from '../scripts/drafts.mjs';
import { loadContentPolicy } from '../scripts/load-search-policy.mjs';

const markdown = (slug, flag = '') =>
  `---\nslug: ${slug}\ndate: 2020-12-01\n${flag}\n---\nA sketch.`;

async function fixture(t) {
  const root = await mkdtemp(path.join(tmpdir(), 'drafts-'));
  t.after(() => rm(root, { recursive: true, force: true }));
  const contentDirectory = path.join(root, 'content');
  const write = async (name, contents) => {
    const file = path.join(contentDirectory, name);
    await mkdir(path.dirname(file), { recursive: true });
    await writeFile(file, contents);
  };
  await write('text/posts/older/one.md', markdown('one', 'draft: true'));
  await write('text/pages/two.md', markdown('two', 'draft: true'));
  await write('text/posts/live.md', markdown('live'));
  await write('text/pages/info.md', markdown('info', 'draft: false'));
  await write('img/one/unused.png', 'private');
  await write('img/two/cover.jpg', 'private');
  await write('img/one-more/cover.jpg', 'shared');
  await write('img/posts/other.png', 'shared');

  const load = async () => {
    const { policies, drafts } = await loadContentPolicy({ contentDirectory });
    return { policies, ...draftSupport(contentDirectory, drafts) };
  };
  return { root, write, load };
}

// Exercise Astro's actual glob matching and removal of stale entries.
async function ids(root, hooks, command, collection) {
  let patterns;
  hooks['astro:config:setup']({
    command,
    updateConfig: ({ vite }) => {
      patterns = JSON.parse(vite.define.__CONTENT_PATTERNS__);
    },
  });

  const entries = new Map([['one', {}], ['two', {}]]);
  const base = pathToFileURL(root + '/');
  const loader = glob({
    base: `./content/text/${collection}`,
    pattern: patterns[collection],
  });
  await loader.load({
    collection,
    config: { root: base, srcDir: new URL('src/', base) },
    store: {
      keys: () => entries.keys(),
      get: id => entries.get(id),
      set: entry => entries.set(entry.id, entry),
      delete: id => entries.delete(id),
    },
    logger: { warn: assert.fail, error: assert.fail },
    entryTypes: new Map([['.md', {
      getEntryInfo({ contents }) {
        return { data: parseFrontmatter(contents).frontmatter };
      },
    }]]),
    generateDigest: text => text,
    parseData: ({ data }) => data,
  });
  return [...entries.keys()].sort();
}

test('only dev loads drafts, including nested posts and pages', async t => {
  const { root, load } = await fixture(t);
  const { hooks, policies } = await load();
  assert(!policies.has('/2020/12/01/one/'));
  assert(!policies.has('/two/'));
  assert(policies.has('/2020/12/01/live/'));
  assert(policies.has('/info/'));
  assert.deepEqual(await ids(root, hooks, 'dev', 'posts'), ['live', 'one']);
  assert.deepEqual(await ids(root, hooks, 'dev', 'pages'), ['info', 'two']);
  for (const command of ['sync', 'build']) {
    assert.deepEqual(await ids(root, hooks, command, 'posts'), ['live']);
    assert.deepEqual(await ids(root, hooks, command, 'pages'), ['info']);
  }
});

test('public copy skips draft sources and artwork until publication', async t => {
  const { root, load, write } = await fixture(t);
  const { hooks } = await load();
  let config;
  hooks['astro:build:setup']({ updateConfig: value => { config = value; } });
  assert.equal(config.publicDir, false);
  const dir = pathToFileURL(path.join(root, 'dist') + '/');
  await hooks['astro:build:generated']({ dir });
  const copied = name => existsSync(new URL(name, dir));
  assert(!copied('text/posts/older/one.md'));
  assert(!copied('text/pages/two.md'));
  assert(!copied('img/one'));
  assert(!copied('img/two'));
  assert(copied('img/one-more/cover.jpg'));
  assert(copied('img/posts/other.png'));
  assert(copied('text/posts/live.md'));
  assert(copied('text/pages/info.md'));

  await write('text/posts/older/one.md', markdown('one', 'draft: false'));
  const published = await load();
  assert(published.policies.has('/2020/12/01/one/'));
  await published.hooks['astro:build:generated']({ dir });
  assert(copied('text/posts/older/one.md'));
  assert(copied('img/one/unused.png'));
  await write('text/pages/two.md', markdown('two'));
  const allPublic = await load();
  allPublic.hooks['astro:build:setup']({ updateConfig: assert.fail });
});

test('invalid flags and unsafe draft paths fail closed', async t => {
  const { load, write } = await fixture(t);
  await write('text/pages/two.md', markdown('two', 'draft: "true"'));
  await assert.rejects(load, /boolean draft flag/);
  for (const slug of ['posts', 'experiments', '../outside']) {
    await write('text/pages/two.md', markdown(slug, 'draft: true'));
    await assert.rejects(load, /Unsafe draft/);
  }
});
