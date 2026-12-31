import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  experiment, experimentLinks, experimentUrl, homeLists,
} from '../src/lib/experiments.mjs';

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

test('the final link can be retired without breaking Recent', () => {
  assert.deepEqual(experimentLinks('# Only posts remain', String), []);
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
