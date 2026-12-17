import assert from 'node:assert/strict';
import { test } from 'node:test';

import { handler } from '../handlers/security_cache_headers.mjs';

const eventFor = (uri) => ({
  Records: [
    {
      cf: {
        request: { uri },
        response: { headers: {} }
      }
    }
  ]
});

test('denies framing for normal pages', async () => {
  const response = await handler(eventFor('/2026/06/13/fail-fast-fix-faster/'));

  assert.equal(response.headers['x-frame-options'][0].value, 'DENY');
});

test('allows same-origin framing for animation assets', async () => {
  const response = await handler(
    eventFor('/animation/aieng26/terminal-stream.html')
  );

  assert.equal(response.headers['x-frame-options'][0].value, 'SAMEORIGIN');
});

test('only the Sydney talk pages can frame the Conffab player', async () => {
  const policy = async uri => {
    const { headers } = await handler(eventFor(uri));
    return headers['content-security-policy'][0].value;
  };
  const player = 'https://conffab.com/wp-admin/admin-ajax.php';
  const normal = await policy('/');
  assert.doesNotMatch(normal, /conffab/);

  for (const page of ['aiesyd26', 'ai2investor26']) {
    for (const suffix of ['', '/', '/index.html']) {
      const csp = await policy(`/${page}${suffix}`);
      const frames = csp.match(/frame-src ([^;]+)/)[1].split(' ');
      assert.ok(frames.includes(player));
      assert.equal(csp.replace(` ${player}`, ''), normal);
    }
    assert.equal(await policy(`/${page}/other.html`), normal);
  }
});
