# site.v5 (Astro)

Astro-based site for ajfisher.me that lives in `site.v5/`.

## Requirements

- Node.js 24 (run `nvm install` from the repository root to match CI)
- npm

## Install

```bash
make install
# or
npm install
```

## Common commands (Makefile)

```bash
make dev        # Start the Astro dev server
make build      # Build the production site (outputs to dist/)
make preview    # Preview the production build
make lint       # Run ESLint
make sync       # Sync Astro content collections/types
make check      # Run Astro type check
make test       # Run lint + type check
```

## npm scripts and Astro CLI

```bash
npm run dev
npm run build
npm run preview
npm run lint

npx astro sync
npx astro check
```

## Content and assets

- Static assets are served from `../content` because `publicDir` is mapped
  there in `astro.config.mjs`.
- Markdown content collections live in `../content/text/posts` and
  `../content/text/pages`, configured in `src/content.config.mjs`.
- Build output goes to `dist/`, and Astro generates `.astro/` during builds.

## Local drafts

Add `draft: true` to a post or page's YAML frontmatter. Run `make dev`
and follow **Local drafts** on the home or first archive page. A backdated
post also appears at its normal date in the archive. Edit the original
Markdown for live updates. The development server serves draft files to
anyone who can reach it, so keep it on localhost for private work.

Keep unpublished images in their own `content/img/<slug>/` directory. For
example, a post with `slug: sketchbook` can use
`![Sketch](../../img/sketchbook/first.png)`. Use a simple filename and a
unique slug containing only letters, numbers, underscores and hyphens.
Shared folders such as `content/img/posts/` remain public.

`make build` excludes drafts from collections, raw Markdown downloads and
the generated site, including the whole matching image folder. `make preview`
serves the last build, not the live drafts. Removing the flag or setting it
to `false` includes the article and folder in the next build, so remove any
unwanted variants first. `index: false` alone does not hide an article.

This repository is public. The draft flag does **not** hide commits on
GitHub. Keep unpublished files untracked; add their paths to your local
`.git/info/exclude` until ready to commit.

## Markdown galleries

Use a gallery for manual browsing in a Markdown post or page. Use
`[ss]` instead for an autoplaying slideshow. No imports or frontmatter
flags are needed. You can put several galleries on the same page.

### One roll

Put `[gallery]` and `[/gallery]` on their own lines with a blank line
on either side of the unordered list. Start each item with one image
and descriptive alt text. Add an optional Markdown caption on the next
indented line or in a separate indented paragraph. Use relative image
paths as below for Astro to generate smaller thumbnails.

```md
[gallery]

- ![Amber LEDs in a hexagon](../../img/posts/js_matrix_led.jpg)
  *Testing the matrix.*
- ![A laptop and a robot](../../img/posts/nodle.jpg)

[/gallery]
```

### Named groups

Nest the images one level under plain text labels. The first image in
each group is its cover in the contact sheet.

```md
[gallery navigation=groups]

- Light
  - ![Amber LEDs in a hexagon](../../img/posts/js_matrix_led.jpg)
  - ![A glowing lamp](../../img/posts/radiator.jpg)
    *The weather forecast, in colour.*
- Robots
  - ![A laptop and a robot](../../img/posts/nodle.jpg)

[/gallery]
```

Choose how the arrows, left/right keys and swipes work:

- `[gallery]` or `[gallery navigation=images]` visits every image in
  order, crossing group boundaries. The counter shows the photo number.
- `[gallery navigation=groups]` steps between groups, returning to the
  last photo selected in each. The counter shows the group number.
  With fewer than two groups, navigation always steps through images.

Both modes wrap. Pick a thumbnail to change photos within a group or a
cover to revisit a group. On narrow screens, open **Groups** for the
covers. Use **Back** or Escape to return without changing groups.
Keyboard navigation works while focus is inside the gallery. Without
JavaScript, all photos and captions appear in a grid.

## Frontmatter

Content in `../content/text/posts` and `../content/text/pages` uses YAML
frontmatter validated by `src/content.config.mjs`.

Required fields:
- `title`: string
- `slug`: string (used in URLs)
- `date`: `YYYY-MM-DD hh:mm:ss+tz` (coerced to a Date)

Optional fields:
- `author`: string (defaults to `ajfisher`)
- `draft`: boolean (defaults to `false`; see [Local drafts](#local-drafts))
- `layout`: `post` | `post.hbt` | `page` | `page.hbt`
- `excerpt`, `twitter_excerpt`: string
- `featureimage`, `listimage`: image paths (relative to the markdown file)
- `imageby`, `imagelink`: string
- `featured`, `smalltitle`, `largetitle`: boolean
- `tags`: comma-separated string (converted into tag objects)
- `readingTime`, `wordCount`: injected by `src/lib/remark-reading-time.mjs`

Notes:
- Post URIs are built as `YYYY/MM/DD/<slug>/`; pages use `<slug>/`.
- Fields outside the schema are ignored by content collection parsing.

## Repo context

For overall repo structure and deployment details, see `../README.md`.
