import assert from 'node:assert/strict';
import test from 'node:test';
import { parseFooter, postArtwork, selectFooter } from '../src/lib/footer.mjs';

const post = (slug, day, changes = {}) => ({
  slug, title: slug, date: new Date(2026, 0, day),
  uri: `2026/01/0${day}/${slug}/`, featured: true, ...changes,
});

const posts = [
  post('older', 1),
  post('first', 5),
  post('second', 4),
  post('third', 3),
  post('fourth', 2),
  post('hidden', 6, { index: false }),
  post('transcript', 7, { featured: false }),
  post('other', 8, { featured: false }),
];

const config = parseFooter(`
lead: [sydney, radio, featured]
features:
  sydney:
    type: talk
    transcript: transcript
    title: Sydney
    label: Watch
    event: AI Engineer Sydney
    duration: 18 min
  investor:
    type: talk
    transcript: other
    title: Investor
    label: Listen
  radio:
    type: experiment
    title: Radio
    label: Play
    layout: after-hours
  race:
    type: experiment
    title: Race
    label: Play
    layout: after-hours
  older:
    layout: after-hours
    image: listimage
`);

function pick({ path = '/', shown = [], lead = config.lead } = {}) {
  return selectFooter({
    config: { ...config, lead }, posts, path,
    shownPosts: shown.map(slug => ({ data: { slug } })),
  });
}

test('talks keep their action, event and duration separate in either slot', () => {
  const [lead] = pick();
  const [, supporting] = pick({ lead: ['radio'] });
  for (const talk of [lead, supporting]) {
    assert.equal(talk.label, 'Watch');
    assert.equal(talk.event, 'AI Engineer Sydney');
    assert.equal(talk.duration, '18 min');
  }
});

test('skips every visible list entry, including the fourth featured post', () => {
  const items = pick({
    shown: ['first', 'second', 'third', 'fourth', 'transcript'],
  });
  assert.deepEqual(items.map(item => item.subject),
    ['transcript', 'radio', 'older']);
  assert.equal(items[0].href, '/sydney/');
});

test('the recording and its transcript both trigger the next lead', () => {
  for (const path of ['/sydney/', '/sydney', '/2026/01/07/transcript/']) {
    const items = pick({ path });
    assert.deepEqual(items.map(item => item.subject),
      ['radio', 'other', 'first']);
    assert.equal(items[0].layout, 'after-hours');
  }
});

test('either experiment can lead without featuring a second experiment', () => {
  for (const slug of ['radio', 'race']) {
    const [lead, talk, post] = pick({ lead: [slug, 'featured'] });
    assert.equal(lead.href, `https://experiments.ajf.io/${slug}/`);
    assert.equal(lead.layout, 'after-hours');
    assert.equal(talk.type, 'talk');
    assert.equal(post.type, 'post');
  }
});

test('a visible card or article suppresses its experiment in the footer', () => {
  const experiment = { slug: 'radio', title: 'Radio' };
  for (const entry of [{ experiment }, post('story', 9, { experiment })]) {
    const items = selectFooter({
      config, path: '/', posts, shownPosts: [{ data: entry }],
    });
    assert.equal(items.find(item => item.type === 'experiment').subject, 'race');
  }
});

test('a recording, transcript and experiment share one footer slot', () => {
  const transcript = post('transcript', 7, { experiment: { slug: 'radio' } });
  const entries = posts.map(p => p.slug === transcript.slug ? transcript : p);
  for (const lead of ['sydney', 'featured', 'radio']) {
    const items = selectFooter({
      config: { ...config, lead: [lead] }, path: '/', posts: entries,
    });
    assert.equal(items.length, 3);
    assert.equal(items[0].subject, 'radio');
    assert.equal(items.filter(item => item.subject === 'radio').length, 1);
    assert.equal(items.filter(item => item.post === transcript).length,
      lead === 'radio' ? 0 : 1);
  }
});

test('an article sharing an experiment slug keeps its own destination', () => {
  const story = post('radio', 9, { experiment: { slug: 'radio' } });
  const choose = lead => selectFooter({
    config: { ...config, lead }, posts: [...posts, story], path: '/',
  });
  assert.equal(choose(['radio'])[0].href, 'https://experiments.ajf.io/radio/');
  const items = choose(['featured']);
  assert.equal(items[0].href, '/' + story.uri);
  assert.equal(items.filter(item => item.subject === 'radio').length, 1);
});

test('an expired experiment leaves both slots at the specified instant', () => {
  const seasonal = parseFooter(`
    lead: [tree, sydney, radio]
    features:
      tree:
        type: experiment
        title: Tree
        label: Play
        until: '2027-01-01T00:00:00+11:00'
  `);
  Object.assign(seasonal.features, config.features);
  const cutoff = Date.parse('2026-12-31T13:00:00Z');
  const choose = (path, now) => selectFooter({ config: seasonal, posts, path, now });
  for (const path of ['/', '/sydney/', '/2026/01/07/transcript/']) {
    const [lead] = choose(path, cutoff - 1);
    assert.equal(lead.href, 'https://experiments.ajf.io/tree/');
    assert.deepEqual(choose(path, cutoff), pick({ path }));
  }
});

test('automatic leads skip the current and related posts, newest first', () => {
  const [lead, talk, experiment] = pick({
    path: '/2026/01/05/first/', shown: ['second', 'fourth'],
    lead: ['featured', 'radio'],
  });
  assert.equal(lead.subject, 'third');
  assert.equal(lead.layout, undefined);
  assert.equal(talk.type, 'talk');
  assert.equal(experiment.type, 'experiment');
});

test('a post can override artwork and layout without being pinned', () => {
  const [lead] = pick({
    shown: ['first', 'second', 'third', 'fourth'], lead: ['featured'],
  });
  assert.equal(lead.layout, 'after-hours');
  const post = {
    featureimage: 'river', listimage: 'hacker', 'listimage-position': '60% 25%',
  };
  assert.deepEqual(postArtwork({ ...lead, post }, true),
    { src: 'hacker', position: '60% 25%' });
  assert.equal(postArtwork({ post }, true).src, 'river');
  assert.equal(postArtwork({ post }, false).src, 'hacker');
  assert.equal(postArtwork({ post: { listimage: 'only' } }, true).src, 'only');
});

test('manual picks also respect exclusions and never repeat a transcript', () => {
  const [fallback] = pick({ lead: ['second', 'radio'], shown: ['second'] });
  assert.equal(fallback.subject, 'radio');
  const items = pick({ lead: ['transcript'] });
  assert.deepEqual(items.map(item => item.href), [
    '/2026/01/07/transcript/', '/investor/', 'https://experiments.ajf.io/radio/',
  ]);
});

test('exhausted lists fall through without duplicating a link', () => {
  const items = pick({ shown: posts.map(p => p.slug), lead: ['featured', 'radio'] });
  assert.deepEqual(items.map(item => item.subject), ['radio', 'transcript', 'other']);
  const automatic = parseFooter('{}');
  assert.deepEqual(selectFooter({ config: automatic, posts: [], path: '/' }), []);
  assert.equal(selectFooter({
    config: automatic, posts: [posts[0]], path: '/',
  }).length, 1);
});

test('invalid layout names fail at build time', () => {
  assert.throws(() => parseFooter('features: { radio: { layout: night } }'));
});

test('a one-off lead never displaces an automatic supporting post', () => {
  const items = pick({ lead: ['radio', 'other', 'featured'] });
  assert.deepEqual(items.map(item => item.subject),
    ['radio', 'transcript', 'first']);
  assert.throws(() => pick({ lead: ['typo'] }), /Unknown footer lead/);
  assert.throws(() => selectFooter({
    config, posts: [...posts, post('radio', 9)], path: '/',
  }), /conflicting footer feature/);
});
