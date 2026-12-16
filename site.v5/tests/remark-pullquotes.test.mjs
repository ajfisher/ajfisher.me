import assert from 'node:assert/strict';
import test from 'node:test';

import remarkPullQuotes from '../src/lib/remark-pullquotes.mjs';

const text = value => ({ type: 'text', value });
const open = { type: 'html', value: '<b>' };
const close = { type: 'html', value: '</b>' };

function transform(children) {
  const paragraph = { type: 'paragraph', children };
  remarkPullQuotes()({ type: 'root', children: [paragraph] });
  return paragraph;
}

test('pulls the complete passage across links and inline formatting', () => {
  const children = [
    text('Before. '), open, text('alongside the "whimsical" we had the '),
    { type: 'link', url: '/example/', children: [text('practical')] },
    text(' '), { type: 'emphasis', children: [text('too')] },
    close, text('. After.'),
  ];
  const original = structuredClone(children);
  const paragraph = transform(children);

  assert.equal(paragraph.data.hProperties['data-pullquote'],
    'Alongside the "whimsical" we had the practical too');
  assert.deepEqual(paragraph.children, original);
});

test('empty and incomplete markers do not produce a decorative quote', () => {
  assert.equal(transform([open, text(' '), close]).data, undefined);
  assert.equal(transform([open, text('just an example')]).data, undefined);
});
