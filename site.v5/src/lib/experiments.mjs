import { z } from 'astro/zod';
import { parse } from 'yaml';
import { tagList } from './tags.mjs';

const slug = z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);
const text = z.string().trim().min(1);
const cut = z.string().regex(/^\/video\/(?:[\w-]+\/)*[\w.-]+\.(mp4|webm)$/);
const video = z.strictObject({
  wide: cut.optional(),
  portrait: cut.optional(),
  duration: z.string().regex(/^\d+:[0-5]\d$/),
  caption: text.optional(),
}).refine(v => v.wide || v.portrait, 'Supply a wide or portrait video');

const fields = { title: text, video: video.optional() };
export const experiment = z.strictObject({ slug, ...fields });
export const experimentUrl = slug => `https://experiments.ajf.io/${slug}/`;

const links = z.record(slug, z.strictObject({
  ...fields,
  date: z.iso.date(),
  excerpt: text,
  tags: tagList,
}));

// Short entries have artwork and actions but no local post URI.
export function experimentLinks(source, artwork) {
  return Object.entries(links.parse(parse(source) ?? {})).map(([slug, link]) => {
    const { date, excerpt, title, video, tags } = link;
    const listimage = artwork(slug);
    if (!listimage) throw new Error(`Missing experiment artwork for ${slug}`);
    return {
      data: {
        date: new Date(date), title, excerpt, listimage, tags,
        experiment: { slug, title, video },
      },
    };
  });
}

// Retire links before filtering by topic, paginating or choosing features.
export function listEntries(posts, links) {
  const covered = new Set(posts.filter(p => !p.data.draft)
    .map(p => p.data.experiment?.slug));
  return [
    ...posts,
    ...links.filter(link => !covered.has(link.data.experiment.slug)),
  ].sort((a, b) => b.data.date - a.data.date);
}

function publishedEntries(posts, links) {
  return listEntries(posts, links).filter(entry => !entry.data.draft);
}

export function feedItems(posts, links, site) {
  // Astro uses the link as the RSS GUID. A later write-up gets its own ID.
  return publishedEntries(posts, links).map(({ data }) => ({
    title: data.title,
    pubDate: data.date,
    description: data.excerpt ?? '',
    link: data.uri
      ? new URL(`/${data.uri}`, site).toString()
      : experimentUrl(data.experiment.slug),
  }));
}

export function homeLists(posts, links) {
  const entries = publishedEntries(posts, links);
  const featured = entries.filter(p => p.data.featured).slice(0, 3);
  const recent = entries.filter(p => !featured.includes(p)).slice(0, 10);
  return { featured, recent };
}

export function archivePage({ data, currentPage }) {
  // Only articles have a local page for the header to link to. Prefer a
  // different article from the homepage lead on the first archive page.
  const articles = data.filter(entry => entry.data.uri);
  const [first, second] = articles.filter(entry => entry.data.featured);
  const featured = currentPage === 1 && second ? second : first ?? articles[0];
  return { featured, items: data.filter(entry => entry !== featured) };
}
