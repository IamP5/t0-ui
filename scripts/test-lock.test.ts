import { spawn, spawnSync, type ChildProcess } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { availableParallelism, tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { maxWorkers } from './test-lock';

const SCRIPT = join(dirname(fileURLToPath(import.meta.url)), 'test-lock.ts');
const LOCKED = [process.execPath, '--import', 'tsx', SCRIPT];
const TIMEOUT = 120_000;

let scratch: string;
let lock: string;
let log: string;
const started: ChildProcess[] = [];

beforeEach(() => {
  scratch = mkdtempSync(join(tmpdir(), 't0-test-lock-'));
  lock = join(scratch, 'lock');
  log = join(scratch, 'log');
});

afterEach(() => {
  for (const child of started.splice(0)) child.kill('SIGKILL');
  rmSync(scratch, { recursive: true, force: true });
});

interface Finished {
  readonly code: number | null;
  readonly err: string;
}

/** Starts `command` under the lock of this test, with no lock inherited from the run of this suite. */
function locked(command: readonly string[], env: Readonly<Record<string, string | undefined>> = {}): { child: ChildProcess; done: Promise<Finished> } {
  const { T0_TEST_LOCK: _inherited, ...rest } = process.env;
  const child = spawn(LOCKED[0]!, [...LOCKED.slice(1), ...command], {
    env: { ...rest, T0_TEST_LOCK_DIR: lock, T0_TEST_LOCK_WAIT_S: '90', ...env },
    stdio: ['ignore', 'ignore', 'pipe'],
  });
  started.push(child);
  let err = '';
  child.stderr!.on('data', (chunk: Buffer) => (err += chunk));
  return { child, done: new Promise((resolve) => child.on('close', (code) => resolve({ code, err }))) };
}

async function until(what: string, test: () => boolean): Promise<void> {
  const start = Date.now();
  while (!test()) {
    if (Date.now() - start > TIMEOUT / 2) throw new Error(`timed out waiting until ${what}`);
    await new Promise((resolve) => setTimeout(resolve, 50));
  }
}

const lines = () => (existsSync(log) ? readFileSync(log, 'utf8').trim().split('\n') : []);
const job = (name: string) => ['sh', '-c', `echo ${name} start >> "${log}"; sleep 1; echo ${name} end >> "${log}"`];

/** The pid of a process that has exited. */
const deadPid = () => spawnSync(process.execPath, ['-e', '']).pid;

function writeOwner(pid: number, started: string): void {
  mkdirSync(lock);
  writeFileSync(
    join(lock, 'owner.json'),
    JSON.stringify({ pid, started, token: `${pid}@${started}`, command: 'ng test registry', cwd: '/some/worktree', since: Date.now() - 5000 }),
  );
}

describe('the test lock', () => {
  it('runs two contending commands one after the other, and the waiter says it queued', { timeout: TIMEOUT }, async () => {
    const first = locked(job('a'));
    await until('the first command holds the lock', () => lines().length === 1);
    const second = locked(job('b'));
    const [a, b] = await Promise.all([first.done, second.done]);
    expect([a.code, b.code]).toEqual([0, 0]);
    expect(lines()).toEqual(['a start', 'a end', 'b start', 'b end']);
    expect(a.err).toBe('');
    expect(b.err).toMatch(/^test-lock: waiting for pid \d+ \(sh -c .* in .*\), which has held the test lock for \d+s\. This is a queue, not a hang\.\ntest-lock: got the test lock after waiting \d+s\.\n$/);
    expect(existsSync(lock)).toBe(false);
  });

  it('takes over a lock whose owner is dead', { timeout: TIMEOUT }, async () => {
    writeOwner(deadPid(), 'Mon Jan  1 00:00:00 2024');
    const run = await locked(job('a')).done;
    expect(run.code).toBe(0);
    expect(run.err).toBe('');
    expect(lines()).toEqual(['a start', 'a end']);
    expect(existsSync(lock)).toBe(false);
  });

  it('does not make a child of the holder wait', { timeout: TIMEOUT }, async () => {
    const run = await locked([...LOCKED, ...job('child')], { T0_TEST_LOCK_WAIT_S: '3' }).done;
    expect(run.code).toBe(0);
    expect(run.err).toBe('');
    expect(lines()).toEqual(['child start', 'child end']);
  });

  it('releases the lock when the holder is killed with SIGTERM', { timeout: TIMEOUT }, async () => {
    const holder = locked(['sh', '-c', `echo held >> "${log}"; exec sleep 60`]);
    await until('the command runs', () => lines().length === 1);
    expect(existsSync(lock)).toBe(true);
    holder.child.kill('SIGTERM');
    expect((await holder.done).code).toBe(143);
    expect(existsSync(lock)).toBe(false);
  });

  it('fails with the holder named, and runs nothing, when the wait passes its limit', { timeout: TIMEOUT }, async () => {
    const self = spawnSync('ps', ['-o', 'lstart=', '-p', String(process.pid)], { encoding: 'utf8' }).stdout.trim();
    writeOwner(process.pid, self);
    const run = await locked(job('a'), { T0_TEST_LOCK_WAIT_S: '1' }).done;
    expect(run.code).toBe(2);
    expect(run.err).toContain(`test-lock: gave up after waiting`);
    expect(run.err).toContain(`held by pid ${process.pid} (ng test registry in /some/worktree)`);
    expect(run.err).toContain('Nothing was run.');
    expect(lines()).toEqual([]);
    expect(existsSync(lock)).toBe(true);
  });

  it('gives the command one vitest worker per core but one, at most 8, unless it names its own', { timeout: TIMEOUT }, async () => {
    const workers = ['sh', '-c', `echo "$VITEST_MAX_WORKERS" >> "${log}"`];
    expect((await locked(workers, { VITEST_MAX_WORKERS: undefined }).done).code).toBe(0);
    expect((await locked(workers, { VITEST_MAX_WORKERS: '2' }).done).code).toBe(0);
    expect(lines()).toEqual([String(maxWorkers(availableParallelism())), '2']);
  });
});

describe('the workers of a run under the lock', () => {
  it('are one per core but one, as vitest gives, so the 4 cores of a GitHub runner get 3', () => {
    expect([1, 2, 4, 8].map(maxWorkers)).toEqual([1, 1, 3, 7]);
  });

  it('are at most 8, the performance cores of the Mac that other agents share', () => {
    expect([9, 12, 32].map(maxWorkers)).toEqual([8, 8, 8]);
  });
});
