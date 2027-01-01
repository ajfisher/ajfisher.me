import assert from 'node:assert/strict';
import { test } from 'node:test';
import { getRssString } from '@astrojs/rss';
import {
  archivePage, experiment, experimentLinks, experimentUrl, feedItems, homeLists,
  listEntries,
} from '../src/lib/experiments.mjs';
import { tagList, tagListings } from '../src/lib/tags.mjs';

const source = `
loops:
  title: Cabin Loops
  date: 2026-12-11
  excerpt: Make a beat.
  video:
    duration: '0:23'
    portrait: /video/tall.mp4
`;
const links = experimentLinks(source, slug => slug + '.webp');
const post = (day, extra = {}) => ({
  data: { date: new Date(Date.UTC(2026, 11, day)), slug: `day-${day}`, ...extra },
});
const project = { slug: 'loops', title: 'Cabin Loops' };
const tagged = experimentLinks(
  source + '  tags: Creative Coding, web, WEB, new topic\n', String
);
const article = (day, tags, extra = {}) => post(day, {
  uri: `day-${day}/`, tags: tagList.parse(tags), ...extra,
});

test('the final link can be retired without breaking Recent', () => {
  assert.deepEqual(experimentLinks('# Only posts remain', String), []);
});

test('RSS interleaves short links and posts by their original dates', () => {
  const site = new URL('https://ajfisher.me/');
  const older = article(1, 'web', { title: 'Older' });
  const newer = article(13, 'web', { title: 'Newer', featured: true });
  const items = feedItems([older, newer], links, site);
  assert.deepEqual(items.map(item => item.link), [
    'https://ajfisher.me/day-13/',
    'https://experiments.ajf.io/loops/',
    'https://ajfisher.me/day-1/',
  ]);
  assert.deepEqual(items[1], {
    title: 'Cabin Loops', description: 'Make a beat.',
    pubDate: new Date('2026-12-11'), link: 'https://experiments.ajf.io/loops/',
  });
});

test('RSS gives a published write-up a new ID and skips drafts', async () => {
  const site = 'https://ajfisher.me';
  const story = article(14, 'web', {
    title: 'How I built it', experiment: project, draft: true,
  });
  const render = () => getRssString({
    title: 'Posts', description: 'Feed', site,
    items: feedItems([story], links, site),
  });
  const before = await render();
  story.data.draft = false;
  const after = await render();
  for (const [xml, url] of [
    [before, 'https://experiments.ajf.io/loops/'],
    [after, 'https://ajfisher.me/day-14/'],
  ]) {
    assert.equal(xml.match(/<item>/g)?.length, 1);
    assert.ok(xml.includes(`<link>${url}</link>`));
    assert.ok(xml.includes(`<guid isPermaLink="true">${url}</guid>`));
  }
  assert.doesNotMatch(before, /How I built it/);
  assert.match(after, /How I built it/);
});

test('the archive keeps backdated, untagged links in their own period', () => {
  const old = experimentLinks(source.replace('2026-12-11', '2019-06-01'),
    String);
  const posts = Array.from({ length: 11 }, (_, i) => article(i + 1, 'web'));
  const earlier = article(12, 'web', { date: new Date('2018-12-07') });
  const later = article(13, 'web', { date: new Date('2020-12-01') });
  const entries = listEntries([earlier, ...posts, later], old);
  assert.deepEqual(entries.slice(11), [later, old[0], earlier]);
  const page = archivePage({ data: entries.slice(11), currentPage: 2 });
  assert.equal(page.featured, later);
  assert.deepEqual(page.items, [old[0], earlier]);
});

test('the archive keeps one featured article above the ordered cards', () => {
  const first = article(13, 'web', { featured: true });
  const second = article(8, 'web', { featured: true });
  const data = listEntries([second, first], links);
  assert.deepEqual(archivePage({ data, currentPage: 1 }), {
    featured: second, items: [first, links[0]],
  });
  assert.deepEqual(archivePage({ data, currentPage: 2 }), {
    featured: first, items: [links[0], second],
  });
});

test('an archive header never promotes a short link into a post', () => {
  const story = article(8, 'web');
  const data = listEntries([story], links);
  for (const currentPage of [1, 2]) {
    assert.deepEqual(archivePage({ data, currentPage }), {
      featured: story, items: links,
    });
    assert.deepEqual(archivePage({ data: links, currentPage }), {
      featured: undefined, items: links,
    });
  }
});

test('links join existing topics once by date, even outside Recent', () => {
  const older = article(1, 'creative coding, web');
  const newer = Array.from({ length: 10 }, (_, i) => article(21 - i, 'web'));
  const posts = [older, ...newer];
  assert.ok(!homeLists(posts, tagged).recent.includes(tagged[0]));
  const topics = tagListings(listEntries(posts, tagged));
  assert.deepEqual(topics, [
    { slug: 'web', name: 'web', items: [...newer, tagged[0], older] },
    {
      slug: 'creative-coding', name: 'creative coding', items: [tagged[0], older],
    },
  ]);
  assert.deepEqual(tagListings(tagged), []);
  assert.deepEqual(tagListings(listEntries([older], links)), tagListings([older]));
});

test('a published story takes over on all topics, even if tags change', () => {
  const older = article(1, 'web');
  const story = article(12, 'audio', { experiment: project, draft: true });
  const topics = () => tagListings(listEntries([older, story], tagged));
  const web = topics().find(t => t.slug === 'web');
  assert.deepEqual(web.items, [tagged[0], older]);
  story.data.draft = false;
  assert.deepEqual(topics(), [
    { slug: 'audio', name: 'audio', items: [story] },
    { slug: 'web', name: 'web', items: [older] },
  ]);
});

test('links join Recent by date without acquiring post metadata', () => {
  const posts = Array.from({ length: 15 }, (_, i) => post(i + 1));
  const { recent } = homeLists(posts, links);
  assert.equal(recent.length, 10);
  assert.equal(recent[4], posts[10]);
  assert.equal(recent[5], links[0]);
  const { data } = recent[5];
  assert.equal(data.uri, undefined);
  assert.equal(data.listimage, 'loops.webp');
  assert.equal(data.experiment.video.portrait, '/video/tall.mp4');
  assert.equal(experimentUrl(data.experiment.slug),
    'https://experiments.ajf.io/loops/');
});

test('only published articles replace links, including older or featured posts', () => {
  const story = post(1, { experiment: project });
  const draft = post(12, { experiment: project, draft: true, featured: true });
  assert.deepEqual(homeLists([draft], links), { featured: [], recent: links });
  assert.deepEqual(homeLists([story], links).recent, [story]);
  const posts = Array.from({ length: 10 }, (_, i) => post(i + 2));
  assert.ok(!homeLists([story, ...posts], links).recent.includes(links[0]));
  story.data.featured = true;
  const older = post(2, { featured: true });
  const other = [4, 3].map(i => post(i, { featured: true }));
  assert.deepEqual(homeLists([story, ...other, older], links), {
    featured: [...other, older], recent: [story],
  });
  assert.deepEqual(homeLists([story, ...other], links), {
    featured: [...other, story], recent: [],
  });
});

test('posts support Play alone, either cut, or both', () => {
  const wide = '/video/race/road.mp4';
  const portrait = '/video/race/tall.webm';
  assert.deepEqual(experiment.parse(project), project);
  for (const files of [{ wide }, { portrait }, { wide, portrait }]) {
    const video = { ...files, duration: '1:03', caption: 'A race.' };
    assert.deepEqual(experiment.parse({ ...project, video }).video, video);
  }
});

test('invalid links, missing artwork and unusable video fail at build time', () => {
  assert.throws(() => experimentLinks(source, () => null), /artwork for loops/);
  assert.throws(() => experimentLinks(source.replace('loops:', '../:'), String));
  assert.throws(() => experimentLinks(source.replace('12-11', '02-30'), String));
  for (const video of [
    {}, { duration: '0:21' }, { wide: '/video/foo.mp4', duration: '1:60' },
    { duration: '0:23', wide: 'https://outside.test/film.mp4' },
    { duration: '0:23', wide: '/video/../film.mp4' },
  ]) assert.throws(() => experiment.parse({ ...project, video }));
});
