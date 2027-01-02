import assert from 'node:assert/strict';
import { test } from 'node:test';
import { observeSelections } from '../src/lib/experiment-selection.mjs';

function fixture() {
  const events = [];
  const listeners = {};
  const page = {
    location: new URL('https://ajfisher.me/post/?draft=hidden#private'),
    gtag: (...args) => events.push(args),
  };
  observeSelections({ addEventListener(k, fn) { listeners[k] = fn; } }, page);
  function tap(path, options = {}) {
    const link = new URL(path, 'https://experiments.ajf.io');
    link.hasAttribute = () => false;
    const type = options.type ?? 'click';
    listeners[type]({
      type, isTrusted: true, target: { closest: () => link }, ...options,
    });
  }
  return { tap, events, page };
}

test('only the project slug survives link decoration and share data', () => {
  const { tap, events } = fixture();
  tap('/cabin-loops/?_gl=secret#project');
  tap('/yssy', { type: 'auxclick', button: 1 });
  tap('/');
  assert.deepEqual(events, ['cabin-loops', 'yssy', 'gallery'].map(slug =>
    ['event', 'experiment_select', {
      experiment_slug: slug, page_location: 'https://ajfisher.me/post/',
    }]));
});

test('ignores cancelled, synthetic, unrelated and nested links', () => {
  const { tap, events, page } = fixture();
  tap('/', { defaultPrevented: true });
  tap('/', { isTrusted: false });
  tap('/', { type: 'auxclick', button: 2 });
  tap('https://experiments.ajf.io.example.com/other/');
  tap('/yssy/api/aircraft');
  tap('/experiments.json');
  delete page.gtag;
  tap('/hearthvale/');
  assert.deepEqual(events, []);
});
