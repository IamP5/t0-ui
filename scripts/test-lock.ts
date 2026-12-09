// One heavy test run at a time on this machine, across every worktree of this repository.
//
//   tsx scripts/test-lock.ts <command> [args]    run the command while holding the lock
//   withTestLock(() => ...)                      the same, in process
//
// The lock is a directory under os.tmpdir(), made with mkdir, which is atomic. Its name comes from
// the main repository's .git folder, which every worktree shares. owner.json in it names the
// holder. A holder whose process is gone is stale, and the next waiter takes the lock over.
//
// The holder puts its token in T0_TEST_LOCK. A process that finds its own T0_TEST_LOCK in
// owner.json runs under the holder, so it does not wait.
//
// A run under the lock also gets VITEST_MAX_WORKERS unless the variable is already set: one worker
// per core but one, and at most 8. See maxWorkers.
//
// T0_TEST_LOCK_WAIT_S sets the longest wait in seconds. T0_TEST_LOCK_DIR sets the directory.
import { spawn, spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, realpathSync, rmdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { availableParallelism, constants, tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const ENV = 'T0_TEST_LOCK';
const POLL_MS = 500;
/** Five agents, each holding the lock for a full `pnpm verify`, wait less than this. */
const WAIT_S = 45 * 60;
/**
 * The workers of one vitest run under the lock, unless VITEST_MAX_WORKERS is already set: one per
 * core but one, as vitest's own default, and at most 8, the performance cores of the maintainer's
 * Mac, which other agents share. More workers than cores slow every test by the ratio: a fixed 8 on
 * the 4 cores of GitHub's runner timed out five K4 and K5 tests.
 */
export const maxWorkers = (cores: number): number => Math.min(8, Math.max(1, cores - 1));
/** A lock directory with no readable owner.json this long after it was made is left over from a crash. */
const HALF_MADE_MS = 10_000;

interface Owner {
  readonly pid: number;
  /** The start time of the process as `ps` prints it. A reused pid has another one. */
  readonly started: string;
  readonly token: string;
  readonly command: string;
  readonly cwd: string;
  /** When the lock was taken, in epoch milliseconds. */
  readonly since: number;
}

export function lockDir(): string {
  const given = process.env['T0_TEST_LOCK_DIR'];
  if (given) return given;
  const git = spawnSync('git', ['rev-parse', '--path-format=absolute', '--git-common-dir'], { cwd: ROOT, encoding: 'utf8' });
  if (git.status !== 0) throw new Error(`test-lock: git could not name the repository of ${ROOT}: ${git.stderr || git.error?.message}`);
  const id = createHash('sha1').update(realpathSync(git.stdout.trim())).digest('hex').slice(0, 12);
  return join(tmpdir(), `t0-ui-test-lock-${id}`);
}

const startOf = (pid: number): string | undefined =>
  spawnSync('ps', ['-o', 'lstart=', '-p', String(pid)], { encoding: 'utf8' }).stdout?.trim() || undefined;

const alive = (owner: Owner) => startOf(owner.pid) === owner.started;

const sleep = (ms: number) => void Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);

const seconds = (ms: number) => `${Math.round(ms / 1000)}s`;

function readOwner(dir: string): Owner | undefined {
  try {
    return JSON.parse(readFileSync(join(dir, 'owner.json'), 'utf8')) as Owner;
  } catch {
    return undefined;
  }
}

const age = (path: string): number | undefined => {
  try {
    return Date.now() - statSync(path).mtimeMs;
  } catch {
    return undefined;
  }
};

function tryTake(dir: string, owner: Owner): boolean {
  try {
    mkdirSync(dir);
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'EEXIST') return false;
    throw error;
  }
  writeFileSync(join(dir, 'owner.json'), JSON.stringify(owner));
  return true;
}

/**
 * Removes the lock when its owner is still the dead one `token` names. A second directory guards
 * the removal, so two waiters that see the same dead owner cannot remove each other's new lock.
 */
function reap(dir: string, token: string | undefined): void {
  const guard = `${dir}.reap`;
  try {
    mkdirSync(guard);
  } catch {
    if ((age(guard) ?? 0) > HALF_MADE_MS) rmSync(guard, { recursive: true, force: true });
    return;
  }
  try {
    if (readOwner(dir)?.token === token) rmSync(dir, { recursive: true, force: true });
  } finally {
    rmdirSync(guard);
  }
}

let held: { readonly dir: string; readonly token: string } | undefined;
let hooked = false;

function release(): void {
  if (!held) return;
  const { dir, token } = held;
  held = undefined;
  delete process.env[ENV];
  if (readOwner(dir)?.token === token) rmSync(dir, { recursive: true, force: true });
}

/**
 * Takes the lock, waiting for its holder, and returns the function that releases it. Returns at
 * once when this process or an ancestor holds it. The lock is also released when the process
 * exits, and on SIGINT and SIGTERM unless `signals` is false and the caller handles them.
 */
export function acquireTestLock(what: string, { signals = true }: { readonly signals?: boolean } = {}): () => void {
  const dir = lockDir();
  const inherited = process.env[ENV];
  if (inherited) {
    const owner = readOwner(dir);
    if (owner?.token === inherited && alive(owner)) return () => {};
  }
  const started = startOf(process.pid);
  if (started === undefined) throw new Error('test-lock: ps did not report the start time of this process, so the lock cannot name its owner.');
  const limit = Number(process.env['T0_TEST_LOCK_WAIT_S'] ?? WAIT_S) * 1000;
  const token = `${process.pid}@${started}`;
  const begin = Date.now();
  let waited = false;
  while (!tryTake(dir, { pid: process.pid, started, token, command: what, cwd: process.cwd(), since: Date.now() })) {
    const owner = readOwner(dir);
    if (owner === undefined) {
      if ((age(dir) ?? 0) > HALF_MADE_MS) reap(dir, undefined);
    } else if (!alive(owner)) {
      reap(dir, owner.token);
      continue;
    } else if (!waited) {
      waited = true;
      console.error(
        `test-lock: waiting for pid ${owner.pid} (${owner.command} in ${owner.cwd}), which has held the test lock for ${seconds(Date.now() - owner.since)}. This is a queue, not a hang.`,
      );
    }
    if (Date.now() - begin > limit)
      throw new Error(
        `test-lock: gave up after waiting ${seconds(Date.now() - begin)} for the test lock ${dir}` +
          (owner ? `, held by pid ${owner.pid} (${owner.command} in ${owner.cwd}) for ${seconds(Date.now() - owner.since)}` : '') +
          `. Nothing was run. Run the command again later, or raise T0_TEST_LOCK_WAIT_S, which is ${limit / 1000} seconds.`,
      );
    sleep(POLL_MS);
  }
  if (waited) console.error(`test-lock: got the test lock after waiting ${seconds(Date.now() - begin)}.`);
  held = { dir, token };
  process.env[ENV] = token;
  process.env['VITEST_MAX_WORKERS'] ??= String(maxWorkers(availableParallelism()));
  if (!hooked) {
    hooked = true;
    process.on('exit', release);
    if (signals)
      for (const signal of ['SIGINT', 'SIGTERM'] as const)
        process.on(signal, () => {
          release();
          process.exit(128 + constants.signals[signal]);
        });
  }
  return release;
}

/** Runs `body` while holding the lock. */
export function withTestLock<T>(what: string, body: () => T): T {
  const done = acquireTestLock(what);
  try {
    return body();
  } finally {
    done();
  }
}

function main(): void {
  const [command, ...args] = process.argv.slice(2);
  if (command === undefined) {
    console.error('usage: tsx scripts/test-lock.ts <command> [args]');
    process.exit(2);
  }
  let done: () => void;
  try {
    done = acquireTestLock([command, ...args].join(' '), { signals: false });
  } catch (error) {
    console.error((error as Error).message);
    process.exit(2);
  }
  const child = spawn(command, args, { stdio: 'inherit' });
  for (const signal of ['SIGINT', 'SIGTERM'] as const) process.on(signal, () => child.kill(signal));
  child.on('error', (error) => {
    done();
    console.error(`test-lock: could not run ${command}: ${error.message}`);
    process.exit(2);
  });
  child.on('exit', (code, signal) => {
    done();
    process.exit(code ?? 128 + (signal ? constants.signals[signal] : 0));
  });
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main();
