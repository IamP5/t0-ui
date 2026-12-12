import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    include: ['packages/**/*.test.ts', 'scripts/**/*.test.ts', 'verification/**/*.test.ts'],
    environment: 'node',
    // Names the folder of the one docs build the files of a run share. See scripts/docs-build.ts.
    globalSetup: ['scripts/docs-build.setup.ts'],
  },
});
