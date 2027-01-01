import { z } from 'astro/zod';
import { slugifyTag } from './utils.mjs';

export const tagList = z.string().default('').transform(value =>
  value.split(',')
    .map(name => name.trim())
    .filter(Boolean)
    .map(name => ({ name, slug: slugifyTag(name) }))
);

// Short links can join a topic, but only articles create and name it.
export function tagListings(entries) {
  const names = new Map();
  for (const { data } of entries) {
    if (!data.uri) continue;
    for (const { slug, name } of data.tags) names.set(slug, name);
  }

  return Array.from(names, ([slug, name]) => ({
    slug, name,
    items: entries.filter(({ data }) => data.tags.some(t => t.slug === slug)),
  }));
}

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
