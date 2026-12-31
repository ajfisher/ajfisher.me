import { z } from 'astro/zod';
import { parse } from 'yaml';
import { experimentUrl } from './experiments.mjs';

const presentation = {
  layout: z.enum(['title-block', 'after-hours']).optional(),
  image: z.enum(['listimage', 'featureimage']).optional(),
};
const promotion = {
  ...presentation,
  title: z.string(),
  label: z.string(),
  description: z.string().optional(),
};
const feature = z.union([
  z.strictObject({ ...presentation, type: z.literal('post').optional() }),
  z.strictObject({
    ...promotion, type: z.literal('talk'), transcript: z.string(),
    event: z.string().optional(),
    duration: z.string().optional(),
  }),
  z.strictObject({
    ...promotion, type: z.literal('experiment'),
    until: z.iso.datetime({ offset: true }).optional(),
  }),
]);

const schema = z.strictObject({
  lead: z.array(z.string()).default(['featured']),
  features: z.record(z.string(), feature).default({}),
});

export const parseFooter = source => schema.parse(parse(source));

const postSubject = post => post.experiment?.slug ?? post.slug;

// A recording and its transcript share a subject, but are distinct links.
// A transcript in a list needn't hide its recording on the homepage.
export function selectFooter({
  config, posts, path, shownPosts = [], now = Date.now(),
}) {
  const { lead, features } = config;
  const here = path.replace(/^\/+|\/+$/g, '');
  const bySlug = new Map(posts.map(post => [post.slug, post]));
  const seen = new Set(shownPosts.map(post => post.data.slug));
  const onPage = new Set(shownPosts.map(post => post.data.experiment?.slug));
  const candidates = new Map();

  for (const key of lead) {
    if (key !== 'featured' && !bySlug.has(key) && !features[key]) {
      throw new Error(`Unknown footer lead: ${key}`);
    }
  }

  for (const [slug, item] of Object.entries(features)) {
    const isPost = !item.type || item.type === 'post';
    const sameExperiment = item.type === 'experiment' &&
      bySlug.get(slug)?.experiment?.slug === slug;
    if ((!sameExperiment && isPost !== bySlug.has(slug)) || slug === 'featured') {
      throw new Error(`Unknown or conflicting footer feature: ${slug}`);
    }
    if (item.type === 'talk') {
      const transcript = bySlug.get(item.transcript);
      if (!transcript) throw new Error(`Unknown transcript: ${item.transcript}`);
      if (here === slug) seen.add(item.transcript);
      if (here === slug || here === transcript.uri.slice(0, -1)) continue;
      candidates.set(slug, {
        ...item, href: `/${slug}/`, subject: postSubject(transcript),
        post: transcript,
      });
    } else if (item.type === 'experiment') {
      if (onPage.has(slug)) continue;
      if (item.until && now >= Date.parse(item.until)) continue;
      candidates.set(slug, {
        ...item, href: experimentUrl(slug), subject: slug,
      });
    }
  }

  const eligible = posts
    .filter(post => post.index !== false && !seen.has(post.slug)
      && post.uri.slice(0, -1) !== here)
    .sort((a, b) => b.date - a.date);
  // An explicit experiment lead still opens the game when a featured story
  // uses the same slug. The automatic "featured" slot can pick the story.
  let featured;
  for (const post of eligible) {
    const sharesKey = features[post.slug]?.type === 'experiment';
    if (!post.featured && (sharesKey || !lead.includes(post.slug))) continue;
    const candidate = {
      type: 'post', label: 'Featured post', title: post.title,
      subject: postSubject(post), href: `/${post.uri}`, post,
      ...(!sharesKey && features[post.slug]),
    };
    candidates.set(sharesKey ? post : post.slug, candidate);
    if (post.featured) featured ??= candidate;
  }

  // A named one-off can lead without displacing the next featured post.
  const items = [...candidates.values()].filter(item =>
    item.type !== 'post' || item.post.featured);
  const primary = lead
    .map(key => key === 'featured' ? featured : candidates.get(key))
    .find(Boolean) ?? featured ?? items[0];
  if (!primary) return [];

  const picks = [primary];
  const available = item => !picks.some(pick => pick.subject === item.subject);
  // Keep one of each kind where possible, then fill any vacancies.
  for (const type of ['talk', 'experiment', 'post']) {
    if (picks.some(pick => pick.type === type)) continue;
    const next = items.find(item => item.type === type && available(item));
    if (next) picks.push(next);
  }
  for (const item of items) {
    if (picks.length === 3) break;
    if (available(item)) picks.push(item);
  }
  return picks;
}

export function postArtwork(item, primary) {
  const { post, image } = item;
  const preferred = image ??
    (primary || item.type === 'talk' ? 'featureimage' : 'listimage');
  const key = post[preferred] ? preferred :
    preferred === 'featureimage' ? 'listimage' : 'featureimage';
  return { src: post[key], position: post[key + '-position'] };
}
