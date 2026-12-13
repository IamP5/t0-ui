import type { Type } from '@angular/core';

export interface ExampleApp {
  /** A dynamic import, so each app ships in its own chunk. */
  readonly load: () => Promise<Type<unknown>>;
  /** Draws the app in the registry's own nova style, not new-york-v4, as upstream does for this app. */
  readonly nova?: true;
}

/** The apps of upstream's app/(app)/examples, by the `:name` of /examples/:name. One line each. */
export const EXAMPLE_APPS: Record<string, ExampleApp> = {
  dashboard: { load: () => import('./dashboard/dashboard').then((m) => m.DashboardExample) },
  authentication: { load: () => import('./authentication/authentication').then((m) => m.AuthenticationExample) },
  playground: { load: () => import('./playground/playground').then((m) => m.PlaygroundExample) },
  // Upstream draws this one with its base-nova components (`@/styles/base-nova/ui-rtl/*`).
  rtl: { load: () => import('./rtl/rtl').then((m) => m.RtlExample), nova: true },
  tasks: { load: () => import('./tasks/tasks').then((m) => m.TasksExample) },
};

export function findExampleApp(name: string): ExampleApp | undefined {
  return Object.hasOwn(EXAMPLE_APPS, name) ? EXAMPLE_APPS[name] : undefined;
}
