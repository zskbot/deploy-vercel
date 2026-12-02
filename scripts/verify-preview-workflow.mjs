import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const workflow = readFileSync(".github/workflows/cloudflare-preview.yml", "utf8");

const required = [
  "workflow_call:",
  "permissions:\n  contents: read",
  "environment: preview",
  "CLOUDFLARE_API_TOKEN",
  "GITHUB_READ_TOKEN",
  "id: deploy\n        run: npm run cf:deploy:preview",
  "wrangler secret put GITHUB_READ_TOKEN",
  "/api/health",
  "/api/ecosystem/repositories",
  "complete.length !== 12",
  "always() && steps.deploy.outcome == 'success' && inputs.run_e2e",
  "node scripts/preview-e2e.mjs"
];

for (const token of required) {
  assert.ok(workflow.includes(token), `Missing required Preview safeguard: ${token}`);
}

const forbidden = [
  /vercel\s+(?:deploy|--prod)/i,
  /wrangler\s+deploy\s+--env(?:ironment)?\s+production/i,
  /wrangler\s+deploy[^\n]*--prod/i,
  /environment:\s*production/i,
  /permissions:[\s\S]*?contents:\s*write/i
];

for (const pattern of forbidden) {
  assert.doesNotMatch(workflow, pattern, `Unsafe production/write pattern detected: ${pattern}`);
}

assert.match(workflow, /https:\/\/\*\.workers\.dev/, "Preview URL must be restricted to workers.dev");
console.log("OPECLAX Deployment Kit safety contract: PASS");
