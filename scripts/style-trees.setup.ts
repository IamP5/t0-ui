// A global setup of vitest.packages.config.ts: brings the trees of components in step with
// projects/registry/src/ui before a test reads one. See style-trees.ts.
import { syncTrees } from './style-trees';

export default function setup(): void {
  syncTrees();
}
