// Writes the rows of the files t0 adds to shadcn's into `uses` of projects/registry/icon-map.json,
// from the fragments of projects/registry/icon-additions, and counts the map again. See
// scripts/icon-additions.ts, and the README.md of that folder for the form of a fragment.
//
// It reads nothing outside the repo, but its output is committed, so it is in MANUAL of
// scripts/gen.ts and is run by hand, before `pnpm gen`:
//   pnpm exec tsx scripts/gen-icon-additions.ts
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

import { runIconAdditions } from './icon-additions';

process.exit(runIconAdditions(resolve(dirname(fileURLToPath(import.meta.url)), '..')));
