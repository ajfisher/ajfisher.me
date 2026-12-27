const wrap = (i, length) => (i + length) % length;

export function galleryNavigation(lengths, mode) {
  const byGroup = mode === 'groups';
  const selected = lengths.map(() => 0);
  const total = lengths.reduce((sum, length) => sum + length, 0);
  let group = 0;

  function select(index, photo = selected[index]) {
    group = index;
    selected[group] = photo;
    const offset = lengths.slice(0, group).reduce((sum, n) => sum + n, 0);
    return {
      group, photo,
      current: 1 + (byGroup ? group : offset + photo),
      total: byGroup ? lengths.length : total,
    };
  }

  function step(direction) {
    const next = wrap(group + direction, lengths.length);
    if (byGroup) return select(next);

    // Crossing a boundary in image mode must not skip previously viewed photos.
    const photo = selected[group] + direction;
    if (photo < 0) return select(next, lengths[next] - 1);
    if (photo === lengths[group]) return select(next, 0);
    return select(group, photo);
  }

  return { select, step };
}

export function initGallery(root) {
  const controls = root.querySelector('.gallery-controls');
  if (!controls) return;

  const sets = [...root.querySelectorAll('[data-gallery-set]')];
  const figures = sets.map(set => [...set.querySelectorAll('figure')]);
  const thumbs = sets.map(set => [...set.querySelectorAll('button')]);
  const covers = [...root.querySelectorAll('.gallery-covers button')];
  const browse = controls.querySelector('[data-action="browse"]');
  const next = controls.querySelector('[data-action="next"]');
  const status = controls.querySelector('[role="status"]');
  const title = controls.querySelector('strong');
  const mode = root.dataset.navigation;
  const nav = galleryNavigation(figures.map(list => list.length), mode);
  let active;

  function show({ group, photo, current, total }) {
    if (active) {
      active.figure.removeAttribute('data-active');
      active.set.removeAttribute('data-active');
      active.thumb?.setAttribute('aria-pressed', 'false');
      active.cover?.setAttribute('aria-pressed', 'false');
    }

    const set = sets[group];
    const figure = figures[group][photo];
    const thumb = thumbs[group][photo];
    const cover = covers[group];
    active = { set, figure, thumb, cover };
    set.setAttribute('data-active', '');
    figure.setAttribute('data-active', '');
    thumb?.setAttribute('aria-pressed', 'true');
    cover?.setAttribute('aria-pressed', 'true');
    title.textContent = set.dataset.gallerySet;
    status.textContent = current + ' / ' + total;
    const unit = mode === 'groups' ? 'Group' : 'Image';
    status.setAttribute('aria-label', [
      unit + ' ' + current + ' of ' + total,
      title.textContent, figure.querySelector('img').alt,
    ].filter(Boolean).join(', '));
  }

  function panel(open) {
    browse.setAttribute('aria-expanded', String(open));
    browse.textContent = open ? 'Back' : 'Groups';
    (open ? active.cover : browse).focus();
  }

  function browsing() {
    return browse.getAttribute('aria-expanded') === 'true' &&
      browse.getClientRects().length > 0;
  }

  browse.addEventListener('click', () => panel(!browsing()));
  controls.querySelector('[data-action="prev"]').addEventListener('click',
    () => show(nav.step(-1)));
  next.addEventListener('click', () => show(nav.step(1)));

  covers.forEach((cover, group) => {
    cover.addEventListener('click', () => {
      show(nav.select(group));
      if (browsing()) panel(false);
    });
  });
  thumbs.forEach((list, group) => list.forEach((button, photo) => {
    button.addEventListener('click', () => show(nav.select(group, photo)));
  }));

  root.addEventListener('keydown', event => {
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    if (browsing() && event.key === 'Escape') return panel(false);
    const direction = { ArrowLeft: -1, ArrowRight: 1 }[event.key];
    if (!direction) return;
    event.preventDefault();
    if (browsing()) {
      const index = covers.indexOf(event.target);
      covers[wrap(index + direction, covers.length)].focus();
      return;
    }
    const onThumb = event.target === active.thumb ||
      event.target.closest('.gallery-thumbs');
    show(nav.step(direction));
    if (onThumb) (active.thumb || next).focus();
    else if (covers.includes(event.target)) active.cover.focus();
    else if (!controls.contains(event.target)) next.focus();
  });

  let start;
  root.addEventListener('pointerdown', event => {
    if (!event.isPrimary || !event.target.matches('figure > img')) {
      start = null;
      return;
    }
    if (event.pointerType === 'mouse') return;
    event.target.setPointerCapture(event.pointerId);
    start = event;
  });
  root.addEventListener('pointercancel', () => { start = null; });
  root.addEventListener('pointerup', event => {
    if (start?.pointerId !== event.pointerId) return;
    const dx = event.clientX - start.clientX;
    const dy = event.clientY - start.clientY;
    start = null;
    if (Math.abs(dx) > Math.max(44, Math.abs(dy) * 1.5)) {
      show(nav.step(dx < 0 ? 1 : -1));
    }
  });

  show(nav.select(0));
  root.setAttribute('data-enhanced', '');
}
