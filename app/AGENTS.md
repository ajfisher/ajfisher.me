# Codex Contributor Guide for `app/`

This directory holds the Lambda@Edge handlers deployed with CloudFront.

## Development

- Functions target Node.js 24 (`nodejs24.x`) in `infra/application/lambda.tf`.
  Use the root `.nvmrc` for local tests.
- Export an async `handler` from each ES module. Node.js 24 on Lambda
  no longer supports callback-based handlers.
- Keep functions concise and free of unused code. Avoid adding dependencies unless absolutely necessary.

## Testing

- Run `make test-app` from the repository root for `app/tests/`. These tests
  run without site dependencies. Run `make test` before committing.

Following these instructions keeps the edge functions small and maintainable.
