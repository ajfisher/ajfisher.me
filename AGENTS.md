# Repository Guide for AI Contributors

This project hosts the source code and infrastructure for **ajfisher.me**. It
is split across several key directories:

- `site.v5/` – Astro-based website.
- `content/` – Shared content, images, and static assets served by the site.
- `app/` – Lambda@Edge handlers used by CloudFront.
- `infra/` – Terraform configuration for provisioning infrastructure.
- `utils/` – Miscellaneous scripts primarily used for deployment tasks.
- `.github/workflows/` – GitHub Actions pipelines for CI/CD.

## Development workflow

Use the provided `Makefile` to perform common tasks. Run `make help` to list
all targets. The most frequently used ones are:

- `make install` – install site dependencies.
- `make dev` – run the Astro development server.
- `make lint` – run ESLint across the site.
- `make test` – run handler and site tests, linting and Astro type checks.
- `make build` – produce a production build to `site.v5/dist`.
- `make deploy` – sync the built site to S3 (normally handled by CI).

Use Node.js 24 for the site and Lambda@Edge tests. Local nvm and CI use
`.nvmrc`. Terraform sets both Lambda runtimes to `nodejs24.x` in
`infra/application/lambda.tf`. Only change the deployed runtime when
explicitly requested.

## Code quality

- Ensure `make test` passes before committing.
- Ensure `make build` passes before committing. This runs the Astro build process
and will validate the site can be built. 
- Keep infrastructure and build scripts up to date and consistent with Terraform
and Astro best practices.
- Try to keep line length to 80 characters where possible for terminal editors

## Commit and PR guidelines

- Use [Conventional Commits](https://www.conventionalcommits.org/) for all
commit messages.
- Pull request descriptions should summarise the changes and include the
results of `make test`.

Following these practices will keep CI passing and maintain the reliability
of the repository.
