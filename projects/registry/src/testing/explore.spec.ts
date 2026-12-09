// K4's search in the harness when the test that runs it times out. See testing/explore.ts.
// This file sits under src because `ng test registry` finds specs only there.
import { explore, press, type Exploration } from '../../testing/explore';
import { mount } from '../../testing/mount';

// Taken before any search fakes the clock, so a mount can take real time.
const realSetTimeout = globalThis.setTimeout;
const realDelay = (ms: number) => new Promise<void>((resolve) => realSetTimeout(resolve, ms));

const exploration = (mountMs: number): Exploration => ({
  component: 'two buttons',
  mount: async () => {
    await mount('<button type="button">One</button><button type="button">Two</button>', []);
    await realDelay(mountMs);
  },
  steps: [press('Tab'), press('Shift+Tab')],
  invariants: [],
});

describe('a K4 search whose test times out', () => {
  // About ten mounts of 100ms each: the search outlasts the test, which vitest then leaves behind.
  it.fails('times out while its search still runs', { timeout: 300 }, async () => {
    await explore(exploration(100));
  });

  it('leaves the next test the real clock and an empty page, and the search of that test runs whole', async () => {
    expect(vi.isFakeTimers()).toBe(false);
    expect(document.body.querySelector('button')).toBeNull();
    const result = await explore(exploration(0));
    expect(result.violations).toEqual([]);
    expect(result.complete).toBe(true);
    expect(vi.isFakeTimers()).toBe(false);
  });
});
