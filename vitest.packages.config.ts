import { defineConfig } from 'vitest/config';

import { scaled } from './projects/registry/testing/timeouts';

export default defineConfig({
  test: {
    include: ['packages/**/*.test.ts', 'scripts/**/*.test.ts', 'verification/**/*.test.ts'],
    environment: 'node',
    // A test that reads every file of every style takes 3 to 4 s alone, and the 5 s of vitest are
    // over when the machine is busy.
    testTimeout: scaled(20_000),
    // The first writes the trees of components the tests read: see scripts/style-trees.ts. The second
    // names the folder of the one docs build the files of a run share: see scripts/docs-build.ts.
    globalSetup: ['scripts/style-trees.setup.ts', 'scripts/docs-build.setup.ts'],
  },
});
