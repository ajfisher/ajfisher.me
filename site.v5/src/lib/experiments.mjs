import { z } from 'astro/zod';
import { parse } from 'yaml';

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
}));

// These entries only participate in the homepage list. They have no post URI.
export function experimentLinks(source, artwork) {
  return Object.entries(links.parse(parse(source) ?? {})).map(([slug, link]) => {
    const { date, excerpt, title, video } = link;
    const listimage = artwork(slug);
    if (!listimage) throw new Error(`Missing experiment artwork for ${slug}`);
    return {
      data: {
        date: new Date(date), title, excerpt, listimage,
        experiment: { slug, title, video },
      },
    };
  });
}

export function homeLists(posts, links) {
  const newest = (a, b) => b.data.date - a.data.date;
  const published = posts.filter(p => !p.data.draft).sort(newest);
  const featured = published.filter(p => p.data.featured).slice(0, 3);
  // Check the whole collection, including the hero and older articles.
  const covered = new Set(published.map(p => p.data.experiment?.slug));
  const recent = [
    ...published.filter(p => !featured.includes(p)),
    ...links.filter(link => !covered.has(link.data.experiment.slug)),
  ].sort(newest).slice(0, 10);
  return { featured, recent };
}
