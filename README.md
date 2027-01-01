# ajfisher.me

Website for ajfisher.me

The site is built with [Astro](https://astro.build/) and lives in `site.v5/`.
Use Node.js 24 for development, tests and builds. With nvm, run `nvm install`
from the repository root to use the version in [`.nvmrc`](.nvmrc). Both
GitHub Actions jobs use that file too.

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

## Experiments

Add a direct link to [experiments.yaml](content/text/experiments.yaml) or
add an `experiment` block to a normal article. The
[authoring guide](site.v5/README.md#experiments) covers both options and
portrait and widescreen video.

## Footer

Edit [footer.yaml](content/text/footer.yaml) to choose what leads. Put
`featured` first in `lead` to let the newest eligible featured post take over.
The [footer guide](docs/footer.md) covers one-off promotions, supporting
links, Title block and After hours, artwork and previewing the fallbacks.

## Build

Run `make test` for all checks, or `make test-app` for the Lambda@Edge
handlers and `make test-site` for the site tests, lint and Astro checks.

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

The site workflow runs the handler tests before building the site. A push
to `master` deploys the static files. The two Lambda@Edge handlers in `app/`
target `nodejs24.x` in [Terraform](infra/application/lambda.tf) and deploy
separately through `infra/prod`.

With AWS credentials configured you can also sync the built site to S3:

```bash
make deploy
```

For [Markdown gallery examples](site.v5/README.md#markdown-galleries),
front matter schema details and content notes see
[site.v5/README.md](site.v5/README.md).

Search indexing conventions, the current legacy URL review, and Search Console
follow-up steps are recorded in
[docs/search-console.md](docs/search-console.md).
