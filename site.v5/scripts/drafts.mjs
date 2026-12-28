import { cp } from 'node:fs/promises';
import path from 'node:path';

export function draftSupport(contentDirectory, drafts) {
  const privatePaths = new Set();
  const patterns = { posts: ['**/*.md'], pages: ['**/*.md'] };
  for (const { collection, file, slug } of drafts) {
    patterns[collection].push('!' + file);
    privatePaths.add(path.join(contentDirectory, 'text', collection, file));
    privatePaths.add(path.join(contentDirectory, 'img', slug));
  }

  return {
    name: 'local-drafts',
    hooks: {
      'astro:config:setup': ({ command, updateConfig }) => {
        // Only dev watches every file. Exclude drafts before Astro imports
        // their images, including when syncing an existing content cache.
        updateConfig({
          vite: {
            define: {
              __CONTENT_PATTERNS__: JSON.stringify(command === 'dev'
                ? { posts: ['**/*.md'], pages: ['**/*.md'] }
                : patterns),
            },
          },
        });
      },
      'astro:build:setup': ({ updateConfig }) => {
        // content/ is also publicDir. Replace Vite's unfiltered copy only
        // when there is private material in the source tree.
        if (privatePaths.size) updateConfig({ publicDir: false });
      },
      'astro:build:generated': async ({ dir }) => {
        if (!privatePaths.size) return;
        await cp(contentDirectory, dir, {
          recursive: true,
          preserveTimestamps: true,
          filter: source => !privatePaths.has(source),
        });
      },
    },
  };
}
