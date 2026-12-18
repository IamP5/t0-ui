// Writes the rules of the `cn-*` names t0 adds to shadcn's into shadcn's eight files of
// projects/registry/src/styles and into projects/registry/style-report.json, from the fragments of
// projects/registry/style-additions. See scripts/style-additions.ts, and the README.md of that
// folder for the form of a fragment.
//
// It reads nothing outside the repo, but its output is committed, so it is in MANUAL of
// scripts/gen.ts and is run by hand, before `pnpm gen`:
//   pnpm exec tsx scripts/gen-style-additions.ts
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

import { runAdditions } from './style-additions';

process.exit(runAdditions(resolve(dirname(fileURLToPath(import.meta.url)), '..')));
