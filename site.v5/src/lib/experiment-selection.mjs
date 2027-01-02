// Cross-domain links are internal to our web stream. Only record the
// destination slug, never the decorated link or a shared project's state.
export function observeSelections(root, page) {
  function selected(event) {
    if (event.defaultPrevented || !event.isTrusted) return;
    if (event.type === 'auxclick' && event.button !== 1) return;
    const link = event.target.closest?.('a[href]');
    if (!link || link.hasAttribute('download')) return;
    const { origin, pathname } = link;
    if (origin !== 'https://experiments.ajf.io') return;
    const slug = pathname === '/' ? 'gallery'
      : pathname.match(/^\/([a-z0-9]+(?:-[a-z0-9]+)*)\/?$/)?.[1];
    if (!slug) return;
    page.gtag?.('event', 'experiment_select', {
      experiment_slug: slug,
      page_location: page.location.origin + page.location.pathname,
    });
  }
  root.addEventListener('click', selected);
  root.addEventListener('auxclick', selected);
}
