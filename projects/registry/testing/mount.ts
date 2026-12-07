// Renders a template with real registry parts, and forks a real part with one thing changed.
// Shared by the K3 and K4 helpers. Never shipped: the registry build reads src/ui and src/lib only.
import { Component, Directive, NO_ERRORS_SCHEMA, resolveForwardRef, type Provider, type Type } from '@angular/core';
import { TestBed, type ComponentFixture } from '@angular/core/testing';

import { removeAnnouncers } from './announcers';

export interface Mounted {
  readonly fixture: ComponentFixture<unknown>;
  /** The host element. Popups can render outside it, so query `document.body` for those. */
  readonly root: HTMLElement;
}

/**
 * Renders `template` in a fresh TestBed, or creates `template` when it is a component class.
 * Every call starts from nothing, so two mounts never share state.
 */
export async function mount(
  template: string | Type<unknown>,
  imports: readonly unknown[] = [],
  properties: Readonly<Record<string, unknown>> = {},
): Promise<Mounted> {
  unmount();
  // A fork that dropped an input must still take the fixture's binding to it, as a plain property.
  const forked = imports.some((entry) => FORKS.has(entry as object));
  if (forked) forkMounts.count++;
  const schemas = forked ? [NO_ERRORS_SCHEMA] : [];
  const host =
    typeof template === 'string'
      ? Component({ template, imports: [...imports] as Type<unknown>[], schemas })(
          class {
            constructor() {
              Object.assign(this, properties);
            }
          },
        )
      : template;
  const fixture = TestBed.createComponent(host);
  fixture.autoDetectChanges();
  await fixture.whenStable();
  return { fixture, root: fixture.nativeElement as HTMLElement };
}

/** Destroys what the last `mount` rendered, ui-sdk's live regions included. `mount` does the same before it renders. */
export function unmount(): void {
  TestBed.resetTestingModule();
  removeAnnouncers();
}

/** Writes inputs as template attributes: strings as `name="value"`, the rest as `[name]="value"`. `undefined` is left out. */
export function attrs(inputs: Readonly<Record<string, unknown>>): string {
  return Object.entries(inputs)
    .filter(([, value]) => value !== undefined)
    .map(([name, value]) => (typeof value === 'string' ? `${name}="${value}"` : `[${name}]="${JSON.stringify(value)}"`))
    .join(' ');
}

// ---- Forking a real part -----------------------------------------------------------------

const FORKS = new WeakSet<object>();

/** How many mounts so far rendered a fork. The rule helpers read it to tell a proof from a rule. */
export const forkMounts = { count: 0 };

interface HostDirectiveConfig {
  directive: Type<unknown>;
  inputs?: string[];
  outputs?: string[];
}

/** The decorator config of a part, as written in its source. */
export interface PartConfig {
  selector?: string;
  exportAs?: string;
  providers?: Provider[];
  hostDirectives?: (Type<unknown> | HostDirectiveConfig)[];
  host?: Record<string, string>;
  template?: string;
  imports?: unknown[];
  [key: string]: unknown;
}

/** One change to a part's decorator config. It returns the changed copy. */
export type Break = (config: PartConfig) => PartConfig;

interface Decorated {
  decorators?: { type: unknown; args?: [PartConfig] }[];
  propDecorators?: unknown;
}

/**
 * A copy of a real part with one thing broken, for a fail proof. The copy runs the real class's
 * constructor and members and takes the real decorator config, changed only by `change`. It has
 * the same selector, so import it in place of the real part.
 *
 * It reads the config the test build keeps on the class. If Angular stops keeping it, this throws:
 * that is an error of the harness, not a defect of the part.
 */
export function forkPart<T>(part: Type<T>, change: Break): Type<T> {
  const decorated = part as Type<T> & Decorated;
  const decorator = decorated.decorators?.find((entry) => entry.type === Directive || entry.type === Component);
  const original = decorator?.args?.[0];
  if (!decorator || !original) {
    throw new Error(
      `HARNESS: ${part.name} carries no decorator config, so forkPart cannot copy it. The test build must be the JIT build that \`ng test registry\` makes.`,
    );
  }
  const copy: PartConfig = {
    ...original,
    providers: [...(original.providers ?? [])],
    hostDirectives: original.hostDirectives?.map((entry) =>
      typeof entry === 'function' ? entry : { ...entry, inputs: [...(entry.inputs ?? [])], outputs: [...(entry.outputs ?? [])] },
    ),
    host: original.host ? { ...original.host } : undefined,
  };
  const changed = change(copy);
  if (JSON.stringify(describeConfig(changed)) === JSON.stringify(describeConfig(original))) {
    throw new Error(`HARNESS: the break given to forkPart(${part.name}) changes nothing in its decorator config.`);
  }

  // Not a subclass: Angular would merge the real part's host bindings back in and undo the break.
  // The fork constructs the real class, so fields, private members and inject() calls all run.
  const Fork = function (this: unknown) {
    return Reflect.construct(part, [], new.target ?? Fork);
  } as unknown as Type<T> & Decorated;
  Object.defineProperties(Fork.prototype, Object.getOwnPropertyDescriptors(part.prototype));
  Object.defineProperty(Fork.prototype, 'constructor', { value: Fork });
  Object.defineProperty(Fork, 'name', { value: `${part.name}Fork` });
  Fork.propDecorators = decorated.propDecorators;

  // A provider or an inject() that names the real class must reach the fork.
  const providers = (changed.providers ?? []).map((provider): Provider => {
    const entry = provider as { provide: unknown; useExisting?: unknown };
    return entry.useExisting && resolveForwardRef(entry.useExisting) === part ? { ...entry, useExisting: Fork } : provider;
  });
  const config = { ...changed, providers: [...providers, { provide: part, useExisting: Fork }] };
  FORKS.add(Fork);
  return (decorator.type as (config: PartConfig) => (type: Type<T>) => Type<T>)(config)(Fork);
}

/** `imports` with the real part replaced by its fork. */
export const swap = (imports: readonly unknown[], real: unknown, fork: unknown): unknown[] => {
  if (!imports.includes(real)) throw new Error('HARNESS: swap: the imports do not hold the part to replace.');
  return imports.map((entry) => (entry === real ? fork : entry));
};

function describeConfig(config: PartConfig): unknown {
  return JSON.parse(
    JSON.stringify(config, (_key, value: unknown) => (typeof value === 'function' ? `fn:${(value as { name: string }).name}` : value)),
  );
}

const entryOf = (config: PartConfig, directive: Type<unknown>, what: string): HostDirectiveConfig => {
  const index = (config.hostDirectives ?? []).findIndex((entry) => (typeof entry === 'function' ? entry : entry.directive) === directive);
  if (index === -1) throw new Error(`HARNESS: ${what}: the part does not host ${directive.name}.`);
  const entry = config.hostDirectives![index]!;
  const object = typeof entry === 'function' ? { directive: entry, inputs: [], outputs: [] } : entry;
  config.hostDirectives![index] = object;
  return object;
};

/** Stops forwarding one input of a hosted directive, as if its name were left out of `inputs`. */
export const withoutInput =
  (directive: Type<unknown>, input: string): Break =>
  (config) => {
    const entry = entryOf(config, directive, `withoutInput(${directive.name}, '${input}')`);
    if (!entry.inputs?.some((name) => name.split(':')[0]!.trim() === input))
      throw new Error(`HARNESS: withoutInput: the part does not forward ${input} of ${directive.name}.`);
    entry.inputs = entry.inputs.filter((name) => name.split(':')[0]!.trim() !== input);
    return config;
  };

/** Stops forwarding one output of a hosted directive. */
export const withoutOutput =
  (directive: Type<unknown>, output: string): Break =>
  (config) => {
    const entry = entryOf(config, directive, `withoutOutput(${directive.name}, '${output}')`);
    if (!entry.outputs?.some((name) => name.split(':')[0]!.trim() === output))
      throw new Error(`HARNESS: withoutOutput: the part does not forward ${output} of ${directive.name}.`);
    entry.outputs = entry.outputs.filter((name) => name.split(':')[0]!.trim() !== output);
    return config;
  };

/** Removes a hosted directive, as if the part never composed it. */
export const withoutHostDirective =
  (directive: Type<unknown>): Break =>
  (config) => {
    entryOf(config, directive, `withoutHostDirective(${directive.name})`);
    config.hostDirectives = config.hostDirectives!.filter((entry) => (typeof entry === 'function' ? entry : entry.directive) !== directive);
    return config;
  };

/** Sets one host binding, or removes it when `value` is `undefined`. */
export const withHost =
  (key: string, value: string | undefined): Break =>
  (config) => {
    const host = { ...(config.host ?? {}) };
    if (value === undefined) {
      if (!(key in host)) throw new Error(`HARNESS: withHost: the part has no host binding "${key}" to remove.`);
      delete host[key];
    } else host[key] = value;
    config.host = host;
    return config;
  };

/** Rewrites a component's inline template. */
export const withTemplate =
  (rewrite: (template: string) => string): Break =>
  (config) => {
    if (typeof config.template !== 'string') throw new Error('HARNESS: withTemplate: the part has no inline template.');
    config.template = rewrite(config.template);
    return config;
  };
