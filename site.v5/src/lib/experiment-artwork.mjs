const artwork = import.meta.glob(
  '../../../content/img/experiments/*.webp', { eager: true, import: 'default' }
);

export function experimentArtwork(slug) {
  return artwork[`../../../content/img/experiments/${slug}.webp`];
}
