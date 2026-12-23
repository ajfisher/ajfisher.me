import { slugifyTag } from './utils.mjs';

// Only post tags generate archives. Talks can also have unarchived topics.
export function tagLinks(tags = [], posts) {
  const unique = new Map();
  for (const tag of tags) {
    const name = (typeof tag === 'string' ? tag : tag.name).trim();
    const slug = slugifyTag(name);
    if (!slug || unique.has(slug)) continue;

    const archived = posts.some(post => post.tags.some(t => t.slug === slug));
    unique.set(slug, { name, href: archived ? `/tagged/${slug}/` : null });
  }
  return [...unique.values()];
}
