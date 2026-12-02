# OPECLAX.AI deployment architecture

This repository is the reusable deployment-control layer for OPECLAX.AI. The application source, Prisma schema, migrations, OpenNext configuration and runtime code remain in the OPECLAX.AI application repository.

## Target runtime

- Next.js 15 and React 19
- OpenNext for Cloudflare Workers
- Cloudflare Workers as the application runtime
- Cloudflare D1 as the Preview database
- GitHub Actions as the CI and deployment orchestrator
- GitHub REST API access for the ecosystem repository registry

Vercel is not part of the OPECLAX.AI deployment path.

## Preview pipeline

1. The calling OPECLAX repository checks out the exact commit that triggered its workflow.
2. Node.js 22 dependencies are installed with `npm ci`.
3. Prisma/D1 schema validation, ESLint, TypeScript and unit tests run before deployment.
4. The workflow verifies that the supplied target is an HTTPS `workers.dev` URL.
5. The caller's `npm run cf:deploy:preview` script builds the Next.js application with OpenNext and deploys the isolated Preview Worker.
6. A fine-grained GitHub token is installed as the Worker secret `GITHUB_READ_TOKEN`.
7. The workflow checks the home page, ecosystem page, health endpoint and live repository registry.
8. The registry gate requires all 12 repositories to return a default branch, update timestamp and latest commit SHA.
9. Optional disposable E2E tests exercise registration, login, API-key creation, Echo API access, revocation and cleanup.

## Required GitHub Environment secrets

Create an environment named `preview` in the calling application repository and configure:

| Secret | Purpose |
| --- | --- |
| `CLOUDFLARE_API_TOKEN` | Deploy the isolated Preview Worker and update its Worker secrets |
| `GITHUB_READ_TOKEN` | Read repository metadata, commits and Actions runs for the 12 registered repositories |

The GitHub token must be fine-grained and read-only, scoped to the required repositories, with:
- Metadata: Read-only
- Contents: Read-only
- Actions: Read-only

Never put either token in source code, workflow inputs, command-line arguments, logs or chat messages. The workflow transfers the GitHub token to the Worker using standard input so it is stored as a Cloudflare Worker secret.

## Release boundaries

- This workflow only deploys to an isolated Cloudflare Preview Worker.
- The Preview URL must use HTTPS and the `workers.dev` hostname.
- It does not contain a Vercel deployment path.
- It does not contain a Production deployment job or Production credentials.
- It does not change DNS, custom domains, the application's `main` branch or production resources.
- A successful Preview is not by itself approval to merge or release.

## Reusable workflow contract

The application repository calls:

```yaml
jobs:
  preview:
    uses: zskbot/deploy-vercel/.github/workflows/cloudflare-preview.yml@<PINNED_COMMIT_SHA>
    with:
      preview_url: https://YOUR-ISOLATED-WORKER.workers.dev
      run_e2e: true
    secrets:
      CLOUDFLARE_API_TOKEN: ${{ secrets.CLOUDFLARE_API_TOKEN }}
      GITHUB_READ_TOKEN: ${{ secrets.GITHUB_READ_TOKEN }}
```

Pin the reusable workflow to a reviewed 40-character commit SHA. Configure the `preview` environment in the calling repository. The calling repository must provide the OPECLAX-specific scripts and files referenced by the workflow, including `cf:deploy:preview`, `wrangler.pr1-preview.jsonc` and `scripts/preview-e2e.mjs`.
