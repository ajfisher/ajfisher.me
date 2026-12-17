# ajfisher.me

Website for ajfisher.me

The site is built with [Astro](https://astro.build/) and lives in `site.v5/`.
Astro 7 and its dependencies require Node `>=22.19.0`. CI builds the site
with Node 22.
The Lambda@Edge handlers in `app/` still run on `nodejs20.x` as configured in
`infra/application/lambda.tf`.

## Install

Clone the repo and install the site dependencies:

```bash
git clone https://github.com/ajfisher/ajfisher.me
cd ajfisher.me
make install
```

## Development

Start the development server with:

```bash
make dev
```

## Footer

Edit [footer.yaml](content/text/footer.yaml) to change the lead. The first
eligible entry in `lead` wins. Use a post slug, a configured talk or experiment,
or `featured` for the newest unseen post with `featured: true`. Put
`featured` first to let new posts take over automatically.

The footer skips the current page and posts already shown in lists or related
links. A recording can appear alongside a transcript in a list, but never on
its own transcript page. Supporting links favour a mix of posts, recordings
and experiments.

Entries in `features` can set `layout: after-hours` instead of the default
`title-block`. Set `image: listimage` or `image: featureimage` to choose the
artwork. An override on a post slug doesn't pin it. Talks use the transcript's
images and link to the talk page at `/<slug>/`. Experiments link to
`https://experiments.ajf.io/<slug>/` and use `content/img/experiments/<slug>.webp`.

## Build

To generate the production build run:

```bash
make build
```

Artifacts are written to `site.v5/dist`.

## Cleaning

Remove installed modules and caches with:

```bash
make clean
```

## Deployment

Deployments are normally performed by GitHub Actions which sync the built
site to S3. If you have AWS credentials configured you can also run:

```bash
make deploy
```

For front matter schema details and content notes see
[site.v5/README.md](site.v5/README.md).

Search indexing conventions, the current legacy URL review, and Search Console
follow-up steps are recorded in
[docs/search-console.md](docs/search-console.md).
