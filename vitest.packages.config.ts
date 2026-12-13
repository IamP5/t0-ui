import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    include: ['packages/**/*.test.ts', 'scripts/**/*.test.ts', 'verification/**/*.test.ts'],
    environment: 'node',
    // The first writes the trees of components the tests read: see scripts/style-trees.ts. The second
    // names the folder of the one docs build the files of a run share: see scripts/docs-build.ts.
    globalSetup: ['scripts/style-trees.setup.ts', 'scripts/docs-build.setup.ts'],
  },
});
