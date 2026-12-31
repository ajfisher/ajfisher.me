import assert from 'node:assert/strict';
import { test } from 'node:test';
import { playCuts } from '../src/lib/experiment-player.mjs';

const files = { wide: '/video/wide.mp4', portrait: '/video/tall.mp4' };

function player(matches, dataset = files) {
  const media = Object.assign(new EventTarget(), { matches });
  const loads = [];
  const video = Object.assign(new EventTarget(), {
    dataset, readyState: 1, duration: 23, paused: true,
    currentTime: 0, playbackRate: 1,
    async play() { this.paused = false; },
    pause() { this.paused = true; },
    removeAttribute(key) { delete this[key]; },
    load() {},
  });
  Object.defineProperty(video, 'src', {
    configurable: true,
    set(value) {
      loads.push(value);
      this.error = null;
      this.readyState = 0;
      this.currentTime = 0;
      this.playbackRate = 1;
      this.paused = true;
    },
  });
  const failure = { hidden: true };
  const dialog = Object.assign(new EventTarget(), {
    dataset: {},
    querySelector: selector => selector === 'video' ? video : failure,
  });
  playCuts(dialog, media);
  return {
    video, loads, failure,
    rotate() {
      media.matches = !media.matches;
      media.dispatchEvent(new Event('change'));
    },
    ready() {
      video.readyState = 1;
      video.dispatchEvent(new Event('loadedmetadata'));
    },
    fail() {
      video.error = new Error('unavailable');
      video.pause();
      video.dispatchEvent(new Event('pause'));
      video.dispatchEvent(new Event('error'));
    },
    close() { dialog.dispatchEvent(new Event('close')); },
  };
}

test('a pause before metadata survives rotation before the pause event', () => {
  const p = player(true);
  p.video.pause();
  p.rotate();
  p.ready();
  assert.equal(p.video.paused, true);
  assert.deepEqual(p.loads, [files.portrait, files.wide]);
  p.close();
});

test('play changes during a pending switch keep the original seek and rate', () => {
  const p = player(false);
  p.ready();
  p.video.currentTime = 9;
  p.video.playbackRate = 1.5;
  p.video.pause();
  p.rotate();
  p.video.play();
  p.rotate();
  p.ready();
  assert.equal(p.video.paused, false);
  assert.equal(p.video.currentTime, 9);
  assert.equal(p.video.playbackRate, 1.5);
  p.close();
});

test('a speed change during loading survives metadata and fallback', () => {
  for (const fallback of [false, true]) {
    const p = player(false);
    p.ready();
    p.video.currentTime = 5.5;
    p.video.playbackRate = 1.25;
    p.rotate();
    assert.equal(p.video.playbackRate, 1.25);
    p.video.playbackRate = 1.75;
    if (fallback) p.fail();
    p.ready();
    assert.equal(p.video.playbackRate, 1.75);
    assert.equal(p.video.currentTime, 5.5);
    p.close();
  }
});

test('a pause while loading survives an automatic fallback', () => {
  const p = player(true);
  p.video.pause();
  p.video.dispatchEvent(new Event('pause'));
  p.fail();
  p.ready();
  assert.equal(p.video.paused, true);
  assert.deepEqual(p.loads, [files.portrait, files.wide]);
  p.close();
});

test('rotation preserves a paused seek, then continues playing on return', () => {
  const p = player(true);
  assert.deepEqual(p.loads, [files.portrait]);
  p.ready();
  p.video.currentTime = 5.5;
  p.video.playbackRate = 1.25;
  p.video.pause();
  p.rotate();
  p.ready();
  assert.equal(p.video.paused, true);
  assert.equal(p.video.currentTime, 5.5);
  assert.equal(p.video.playbackRate, 1.25);
  p.video.play();
  p.rotate();
  p.ready();
  assert.equal(p.video.paused, false);
  assert.equal(p.video.currentTime, 5.5);
  p.close();
  p.rotate();
  assert.equal(p.video.paused, true);
  assert.deepEqual(p.loads, [files.portrait, files.wide, files.portrait]);
});

test('a single cut loads once regardless of orientation', () => {
  for (const [cut, url] of Object.entries(files)) {
    const p = player(cut === 'wide', { [cut]: url });
    p.ready();
    p.rotate();
    assert.deepEqual(p.loads, [url]);
    p.close();
  }
});

test('failed switches fall back once and a second failure leaves Play available', () => {
  const p = player(false);
  p.ready();
  p.video.currentTime = 7;
  p.rotate();
  p.fail();
  p.ready();
  assert.equal(p.video.currentTime, 7);
  assert.equal(p.video.paused, false);
  p.rotate();
  p.fail();
  assert.equal(p.failure.hidden, false);
  assert.equal(p.video.hidden, true);
  assert.deepEqual(p.loads, [files.wide, files.portrait, files.wide]);
  p.close();
  assert.equal(p.failure.hidden, true);
});
