// K3: renders a component once for every combination of its finite inputs and checks each part's
// contract in every one: role, accessible name, data-slot, attributes, classes. Runs in jsdom
// under `ng test registry`. The product is full: no sampling, no pairwise shortcut.
import { queryAllByRole } from '@testing-library/dom';
import { checkPattern, type Pattern } from '@ui-sdk/core/testing';

import { forkMounts, mount, type Mounted } from './mount';

export type Axes = Readonly<Record<string, readonly unknown[]>>;
export type Combination<A extends Axes> = { readonly [K in keyof A]: A[K][number] };

/**
 * Lists every member of a string union, and fails to compile when one is missing or unknown:
 *
 *   const variants = allOf<ButtonVariant>()(['default', 'outline', …]);
 *
 * This is what ties a K3 rule to the component's cva: add a variant and the spec stops compiling
 * until the rule covers it. `ng test` and `pnpm typecheck` both type-check the spec.
 */
export function allOf<T extends string>() {
  return <const L extends readonly T[]>(
    values: L & ([Exclude<T, L[number]>] extends [never] ? unknown : { readonly missing: Exclude<T, L[number]> }),
  ): L => values;
}

/** Every combination of the axes' values, the first axis varying slowest. */
export function product<A extends Axes>(axes: A): Combination<A>[] {
  let combinations: Record<string, unknown>[] = [{}];
  for (const [name, values] of Object.entries(axes)) {
    if (values.length === 0) throw new Error(`HARNESS: the axis ${name} has no value, so the product is empty.`);
    combinations = combinations.flatMap((left) => values.map((value) => ({ ...left, [name]: value })));
  }
  return combinations as Combination<A>[];
}

/** What one part must look like in one combination. Leave a field out to not check it. */
export interface PartContract {
  /** The part's class name, for messages. */
  readonly part: string;
  /** A CSS selector under the page body that matches the part's element exactly once, or `count` times. */
  readonly selector: string;
  /** How many elements must match. Defaults to 1. With 0 the part must be absent and nothing else is checked. */
  readonly count?: number;
  /** The ARIA role, explicit or implied by the element. */
  readonly role?: string;
  /** The accessible name. Needs `role`. */
  readonly name?: string | RegExp;
  /** The `data-slot` value. */
  readonly slot?: string;
  /** Exact attribute values. `null` means the attribute must be absent. */
  readonly attributes?: Readonly<Record<string, string | null>>;
  /** Classes that must be on the element. */
  readonly classes?: readonly string[];
  /** Classes that must not be: the ones a user class or another variant replaces. */
  readonly absent?: readonly string[];
}

export interface VariantCheck<A extends Axes> {
  readonly component: string;
  /** Each finite input and every value it takes. A value of `undefined` means the input is not set. */
  readonly axes: A;
  readonly imports: readonly unknown[];
  readonly template: (inputs: Combination<A>) => string;
  readonly parts: (inputs: Combination<A>) => readonly PartContract[];
  /** Runs after the render and before the checks, for a part that shows only once opened. */
  readonly prepare?: (mounted: Mounted, inputs: Combination<A>) => Promise<void>;
  /**
   * A WAI-ARIA pattern for ui-sdk's `checkPattern`. Only for a primitive this repo defines itself
   * with `definePrimitive`. A part that wraps a ui-sdk directive must not pass it: ui-sdk tests its
   * own components, and the `pattern-check` convention flags the option there. The check activates
   * items, so give it a fixture with safe actions.
   */
  readonly pattern?: Pattern;
}

export interface VariantResult {
  readonly kind: 'K3';
  readonly component: string;
  readonly combinations: number;
  readonly checks: number;
  readonly failures: readonly string[];
  /** True when a fork of a real part was rendered: the run is a fail proof, not the rule. */
  readonly forked: boolean;
  /** One line: what was covered and to what bound. */
  readonly summary: string;
}

const show = (value: unknown) => (value === undefined ? 'unset' : String(value));

export async function checkVariants<A extends Axes>(config: VariantCheck<A>): Promise<VariantResult> {
  const combinations = product(config.axes);
  const failures: string[] = [];
  let checks = 0;
  const parts = new Set<string>();
  const forksBefore = forkMounts.count;

  for (const inputs of combinations) {
    const label = `[${Object.entries(inputs).map(([name, value]) => `${name}=${show(value)}`).join(', ')}]`;
    const fail = (part: string, message: string) => failures.push(`${part} ${label}: ${message}`);
    let mounted: Mounted;
    checks++;
    try {
      mounted = await mount(config.template(inputs), config.imports);
      await config.prepare?.(mounted, inputs);
    } catch (error) {
      fail(config.component, `does not render: ${(error as Error).message.split('\n')[0]}`);
      continue;
    }
    const body = document.body;

    for (const contract of config.parts(inputs)) {
      parts.add(contract.part);
      const found = body.querySelectorAll(contract.selector);
      checks++;
      const count = contract.count ?? 1;
      if (found.length !== count) {
        fail(contract.part, `${found.length} elements match ${contract.selector}, expected ${count}`);
        continue;
      }
      if (count !== 1) continue;
      const element = found[0] as HTMLElement;
      if (contract.name !== undefined && contract.role === undefined)
        throw new Error(`HARNESS: the contract of ${contract.part} gives a name and no role. An accessible name is read through the role.`);
      if (contract.role !== undefined) {
        checks++;
        const withRole = queryAllByRole(body, contract.role);
        if (!withRole.includes(element)) fail(contract.part, `does not have the role ${contract.role}`);
        else if (contract.name !== undefined) {
          checks++;
          if (!queryAllByRole(body, contract.role, { name: contract.name }).includes(element))
            fail(contract.part, `its accessible name is not ${contract.name}`);
        }
      }
      if (contract.slot !== undefined) {
        checks++;
        if (element.getAttribute('data-slot') !== contract.slot)
          fail(contract.part, `data-slot is ${JSON.stringify(element.getAttribute('data-slot'))}, expected "${contract.slot}"`);
      }
      for (const [name, expected] of Object.entries(contract.attributes ?? {})) {
        checks++;
        const actual = element.getAttribute(name);
        if (actual !== expected)
          fail(contract.part, `${name} is ${JSON.stringify(actual)}, expected ${JSON.stringify(expected)}`);
      }
      for (const name of contract.classes ?? []) {
        checks++;
        if (!element.classList.contains(name)) fail(contract.part, `lacks the class ${name}`);
      }
      for (const name of contract.absent ?? []) {
        checks++;
        if (element.classList.contains(name)) fail(contract.part, `still has the class ${name}`);
      }
    }
    if (config.pattern) {
      checks++;
      try {
        await checkPattern(mounted.root, config.pattern);
      } catch (error) {
        fail(config.component, `fails the ${config.pattern} pattern: ${(error as Error).message}`);
      }
    }
  }

  const sizes = Object.entries(config.axes).map(([name, values]) => `${values.length} ${name}`);
  const summary =
    `K3 ${config.component}: ${combinations.length} combinations (${sizes.join(' x ')}), the full product, ` +
    `${checks} checks on ${[...parts].join(', ')}${config.pattern ? ` and the ${config.pattern} pattern` : ''}. ` +
    `Bound: none. Scope: the first render in jsdom, so roles, names, attributes and class names, not painted style.`;
  return { kind: 'K3', component: config.component, combinations: combinations.length, checks, failures, forked: forkMounts.count > forksBefore, summary };
}
