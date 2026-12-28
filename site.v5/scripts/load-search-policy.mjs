import fs from 'node:fs/promises';
import path from 'node:path';

import { parseFrontmatter } from '@astrojs/markdown-remark';

import tagMetadata from '../../content/lib/tag_data.json' with { type: 'json' };
import { pageUri, postUri } from '../src/lib/content-route.mjs';
import { slugifyTag } from '../src/lib/utils.mjs';

const markdownFiles = async (directory) => {
  const entries = await fs.readdir(directory, { withFileTypes: true });
  const files = [];

  for (const entry of entries) {
    const entryPath = path.join(directory, entry.name);

    if (entry.isDirectory()) {
      files.push(...await markdownFiles(entryPath));
    } else if (entry.isFile() && entry.name.endsWith('.md')) {
      files.push(entryPath);
    }
  }

  return files;
};

const readFrontmatter = async (filePath) => {
  const source = await fs.readFile(filePath, 'utf8');
  const { frontmatter, rawFrontmatter } = parseFrontmatter(source);

  if (!rawFrontmatter) {
    throw new Error(`Missing frontmatter in ${filePath}`);
  }

  return frontmatter;
};

export const loadContentPolicy = async ({ contentDirectory }) => {
  const policies = new Map();
  const drafts = [];

  for (const collection of ['posts', 'pages']) {
    const directory = path.join(contentDirectory, 'text', collection);
    for (const filePath of await markdownFiles(directory)) {
      const data = await readFrontmatter(filePath);
      if (data.draft !== undefined && typeof data.draft !== 'boolean') {
        throw new Error(`Expected a boolean draft flag in ${filePath}`);
      }
      if (data.draft === true) {
        const file = path.relative(directory, filePath).split(path.sep).join('/');
        // Draft filenames become literal exclusions in Astro's glob loader.
        if (!/^[\w./ -]+$/.test(file) || typeof data.slug !== 'string' ||
            !/^[\w-]+$/.test(data.slug) || /^(posts|experiments)$/i.test(data.slug)) {
          throw new Error(`Unsafe draft filename or image folder: ${file}`);
        }
        drafts.push({ collection, file, slug: data.slug });
        continue;
      }
      const uri = collection === 'posts'
        ? postUri(data.date, data.slug)
        : pageUri(data.slug);

      policies.set(`/${uri}`, {
        index: data.index,
        lastmod: data.updated ?? data.date,
      });
    }
  }

  for (const metadata of tagMetadata) {
    if (metadata.index === false) {
      policies.set(`/tagged/${slugifyTag(metadata.tag)}/`, {
        index: false,
      });
    }
  }

  return { policies, drafts };
};
