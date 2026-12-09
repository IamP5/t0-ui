// Every time budget of `ng test registry` and `ng test docs`, scaled in one place: test timeouts,
// the default test timeout and Testing Library's waits. A number in a spec is what the test may
// take on the maintainer's Mac, which set it. A machine that is slower per core takes longer for
// the same work, so there each budget is multiplied by T0_TEST_TIMEOUT_SCALE.
//
// CI sets it in .github/workflows/ci.yml. GitHub's runner ran the same tests 2.4 to 2.8 times
// slower per core than an M4 Pro at the same 3 workers, so the K5 search of the preview block,
// 11s here against its 30s, would pass or time out by chance there.

// A module of its own: the spec tsconfigs leave out Node's types, and the workers have `process`.
declare const process: { readonly env: Readonly<Record<string, string | undefined>> };

const given = process.env['T0_TEST_TIMEOUT_SCALE'];
const scale = given === undefined || given === '' ? 1 : Number(given);
if (!(scale >= 1)) throw new Error(`T0_TEST_TIMEOUT_SCALE must be a number of at least 1, not "${given}".`);

/** How many times longer than on the maintainer's Mac a test may take on this machine. */
export const TIMEOUT_SCALE = scale;

/** A time budget in milliseconds, set on the maintainer's Mac, for this machine. */
export const scaled = (ms: number): number => Math.round(ms * TIMEOUT_SCALE);
