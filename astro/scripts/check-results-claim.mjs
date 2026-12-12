#!/usr/bin/env node
// Guard for the homepage REAL RESULTS claim.
//
// The section is allowed to ship without the numeric claim. What is not allowed is
// rendering an unapproved numeric claim (currently "up to 96%") into the production site.
// Keep the claim in src/config/results-claims.json and only render it after:
//   - status === "approved"
//   - source is a real, traceable reference
//   - market/scenario wording has been reviewed
//
// Local/preview builds warn; Netlify production builds fail closed.

import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, '..');
const claimPath = path.join(root, 'src/config/results-claims.json');
const claim = JSON.parse(readFileSync(claimPath, 'utf8')).hairReduction;

const scannedFiles = [
  'src/components/BeforeAfterResults.astro',
  'src/pages/index.astro',
  'src/pages/products/index.astro',
  'src/pages/products/[slug].astro',
  'src/pages/blog/[slug].astro',
];

const text = scannedFiles
  .map((relative) => {
    try {
      return readFileSync(path.join(root, relative), 'utf8');
    } catch {
      return '';
    }
  })
  .join('\n');

const usesNumericClaim = /96\s*%|up\s+to\s+96|hairReduction\s*\.\s*value/i.test(text);
const isProduction = process.env.CONTEXT === 'production';
const label = `results claim (${claim.status})`;

if (claim.status === 'approved' && !claim.source) {
  console.error(`[${label}] approved without a source. Add the traceable source before building.`);
  process.exit(1);
}

if (claim.status !== 'approved' && usesNumericClaim) {
  const message = `[${label}] numeric claim is rendered while unapproved. Remove it, or approve the claim with a source.`;
  if (isProduction) {
    console.error(message);
    process.exit(1);
  }
  console.warn(`${message} (non-production build; not blocking)`);
} else if (claim.status !== 'approved') {
  console.log(`[${label}] numeric claim is not rendered. Pending claim kept out of built HTML.`);
} else {
  console.log(`[${label}] approved; source: ${claim.source}`);
}
