// Keep one video element so volume, mute and native controls survive rotation.
export function playCuts(dialog, portrait) {
  const video = dialog.querySelector('video');
  const failure = dialog.querySelector('[role="status"]');
  const sources = { ...video.dataset };
  video.muted = true;
  let current;
  let pendingTime;
  let playing = true;

  // Sample the live control state before replacing src. A failed load can
  // pause the element itself, so keep the last intent when falling back.
  function rememberPlayback() {
    if (!video.error) playing = !video.paused && !video.ended;
  }

  function choose() {
    const order = portrait.matches ? ['portrait', 'wide'] : ['wide', 'portrait'];
    const next = order.find(key => sources[key]);
    if (!next) {
      failure.hidden = false;
      video.hidden = true;
      return;
    }
    if (next === current) return;

    if (current) rememberPlayback();
    // Keep the original seek across rapid rotations, even if play changes.
    pendingTime ??= video.currentTime;
    current = next;
    dialog.dataset.cut = next;
    // Loading a new src resets the rate. Restore it immediately so changes
    // made with the native controls during loading still take effect.
    const rate = video.playbackRate;
    video.src = sources[next];
    video.playbackRate = rate;
    // A paused switch still needs metadata to restore the playhead.
    video.preload = 'metadata';
    if (playing) video.play().catch(() => {});
  }

  const lifecycle = new AbortController();
  const options = { signal: lifecycle.signal };
  portrait.addEventListener('change', choose, options);
  video.addEventListener('play', rememberPlayback, options);
  video.addEventListener('pause', rememberPlayback, options);
  video.addEventListener('loadedmetadata', () => {
    if (!video.readyState) return;
    if (pendingTime) video.currentTime = Math.min(pendingTime, video.duration);
    pendingTime = null;
  }, options);
  video.addEventListener('error', () => {
    if (!video.error) return;
    delete sources[current];
    choose();
  }, options);
  dialog.addEventListener('close', () => {
    lifecycle.abort();
    video.pause();
    video.removeAttribute('src');
    video.load();
    video.hidden = false;
    failure.hidden = true;
  }, { once: true });
  choose();
}

export function initWatch(link) {
  // The link opens the file directly without JavaScript or native dialogs.
  const dialog = link.nextElementSibling;
  if (!dialog?.showModal) return;
  link.setAttribute('aria-haspopup', 'dialog');
  link.addEventListener('click', event => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    dialog.showModal();
    playCuts(dialog, window.matchMedia(
      '(max-width: 820px) and (orientation: portrait)'
    ));
  });
  dialog.addEventListener('click', event => {
    if (event.target === dialog) dialog.close();
  });
}
