// How a spec states the verdict of a K3 or K4 rule. Both write the rule's kind and what it
// covered into the test's meta, which `scripts/verify.ts` reads from the JSON report: a pass then
// says its scope and bound, and `--prove` can count the fail proofs of each kind.

/** What `checkVariants` and `explore` return. */
export interface RuleResult {
  readonly kind: 'K3' | 'K4';
  readonly component: string;
  readonly failures: readonly string[];
  readonly summary: string;
  /** K4 only: false when a bound cut the search short. */
  readonly complete?: boolean;
  /** True when the run rendered a fork made by `forkPart`. */
  readonly forked: boolean;
}

/** What scripts/verify.ts finds under `meta.t0` of a test in the JSON report. */
export interface RuleMeta {
  readonly kind: 'K3' | 'K4';
  readonly proof: boolean;
  readonly summary: string;
}

interface Task {
  meta: object;
}

const record = (task: Task, meta: RuleMeta) => {
  (task.meta as { t0?: RuleMeta }).t0 = meta;
};

/** The rule holds: no failure, and for K4 the search was not cut short. */
export function holds(task: Task, result: RuleResult): void {
  if (result.forked) {
    throw new Error(`HARNESS: ${result.kind} ${result.component}: \`holds\` was given a run on a fork. A rule holds on the real parts. Use \`catches\` for a fork.`);
  }
  record(task, { kind: result.kind, proof: false, summary: result.summary });
  if (result.failures.length > 0) {
    throw new Error(
      `${result.kind} ${result.component} found ${result.failures.length}:\n  ${result.failures.join('\n  ')}\n\n${result.summary}`,
    );
  }
  if (result.complete === false) {
    throw new Error(
      `${result.kind} ${result.component} did not finish: ${result.summary}\nShrink the fixture or the steps until the search ends inside the bound, or raise the bound and say why in the spec.`,
    );
  }
}

/**
 * The fail proof: the same rule, run on a fork of a real part, must report a failure that matches
 * `expected`. A fork that passes means the rule cannot see that break.
 */
export function catches(task: Task, result: RuleResult, expected: RegExp): void {
  if (!result.forked) {
    throw new Error(
      `HARNESS: ${result.kind} ${result.component}: the proof rendered no fork. A fail proof breaks a copy of a real part with \`forkPart\`, never the fixture, the model or the contract.`,
    );
  }
  const caught = result.failures.find((failure) => expected.test(failure));
  if (result.failures.some((failure) => /^NONDETERMINISTIC|HARNESS/.test(failure))) {
    throw new Error(`${result.kind} ${result.component}: the proof hit a harness fault, which proves nothing:\n  ${result.failures.join('\n  ')}`);
  }
  if (!caught) {
    throw new Error(
      `${result.kind} ${result.component}: the broken fork was NOT caught. Expected a failure matching ${expected}, got ` +
        (result.failures.length ? `:\n  ${result.failures.join('\n  ')}` : 'none.'),
    );
  }
  record(task, { kind: result.kind, proof: true, summary: `caught: ${caught.replace(/\s+/g, ' ')}` });
}
