# OPECLAX.AI — Cloudflare Preview Deployment Kit

<pre>
OPECLAX.AI
DEPLOYMENT CONTROL PLANE
CLOUDFLARE WORKERS  /  OPENNEXT  /  D1  /  GITHUB ACTIONS
</pre>

This repository provides the reusable GitHub Actions deployment workflow for **OPECLAX.AI**.

The repository previously contained only a pointer to the upstream Next.js/Vercel template. OPECLAX.AI does not use Vercel as its deployment platform. Its target runtime is **Cloudflare Workers + OpenNext + D1**, so this repository is now aligned to that architecture.

## What this repository owns

- A reusable GitHub Actions workflow for controlled OPECLAX Preview deployments
- Pre-deployment validation: Prisma, lint, TypeScript and unit tests
- Cloudflare Worker deployment through the calling application's existing `cf:deploy:preview` script
- Secure transfer of the read-only GitHub API token into the Preview Worker
- Runtime smoke checks for the home page, ecosystem page and health endpoint
- A strict live-metadata gate for all 12 ecosystem repositories
- Optional disposable E2E checks for registration, login, API keys, Echo API, revocation and cleanup
- CI checks that lint the workflow and enforce the Preview-only deployment contract

## Architecture

| Layer | OPECLAX.AI target |
| --- | --- |
| Application | Next.js 15 / React 19 |
| Cloud adapter | OpenNext |
| Runtime | Cloudflare Workers |
| Preview database | Cloudflare D1 |
| CI/CD | GitHub Actions |
| Repository metadata | GitHub REST API, read-only |

The application source stays in the OPECLAX.AI application repository. This repository is the deployment control plane; it is not a second copy of the application.

## Deployment safety

<pre>
Commit / Pull Request
        |
        v
  Schema + Lint + TypeScript + Tests
        |
        v
  Cloudflare Preview Worker
        |
        v
  Worker Secret: GITHUB_READ_TOKEN
        |
        v
  HTTP + Health + 12-Repository Metadata
        |
        v
  Disposable E2E (optional)
</pre>

- Preview only; the target URL must be an HTTPS `workers.dev` URL.
- No Vercel deployment.
- No Production deployment job, `--prod` flag or Production credential.
- No DNS or custom-domain changes.
- No application `main` changes, PR merge or release approval.
- Tokens are passed as GitHub Environment secrets and never committed.

## Required secrets

Create a GitHub Environment named `preview` in the **calling OPECLAX.AI application repository**:

| Secret | Required scope |
| --- | --- |
| `CLOUDFLARE_API_TOKEN` | Deploy the isolated Preview Worker and manage its secrets |
| `GITHUB_READ_TOKEN` | Fine-grained, read-only access to the 12 registered repositories |

The GitHub token requires **Metadata: Read-only**, **Contents: Read-only**, and **Actions: Read-only**. The workflow installs it on the Preview Worker as `GITHUB_READ_TOKEN` using Wrangler standard input.

## Use from OPECLAX.AI

After this repository's changes are reviewed and merged, call the reusable workflow from the OPECLAX.AI application repository. Pin it to the reviewed commit SHA:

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

The caller must already contain the OPECLAX application scripts and Cloudflare configuration used by the workflow, including `npm run cf:deploy:preview`, `wrangler.pr1-preview.jsonc` and `scripts/preview-e2e.mjs`.

See [deployment architecture](docs/architecture.md) for the full workflow contract and safety boundaries.

## Validation

Run the local contract check:

```bash
node scripts/verify-preview-workflow.mjs
```

GitHub Actions runs actionlint and the Preview safety-contract test on pull requests and pushes to `main`.

---

**Status:** Deployment workflow template prepared for review. It does not deploy any environment by itself until called by the OPECLAX.AI application repository.
