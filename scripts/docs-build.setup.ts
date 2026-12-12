// The global setup of vitest.packages.config.ts: names the folder that holds the one docs build of
// this run, and removes it when the run ends. It builds nothing: scripts/docs-build.ts builds when
// the first test file asks, so a run of files that need no build pays for none.
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { SHARED_ENV } from './docs-build';

export default function setup(): () => void {
  const dir = mkdtempSync(join(tmpdir(), 't0-docs-build-'));
  process.env[SHARED_ENV] = dir;
  return () => {
    delete process.env[SHARED_ENV];
    rmSync(dir, { recursive: true, force: true });
  };
}
