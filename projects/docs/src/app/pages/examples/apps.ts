import type { Type } from '@angular/core';

export interface ExampleApp {
  /** A dynamic import, so each app ships in its own chunk. */
  readonly load: () => Promise<Type<unknown>>;
}

/** The apps of upstream's app/(app)/examples, by the `:name` of /examples/:name. One line each. */
export const EXAMPLE_APPS: Record<string, ExampleApp> = {
  dashboard: { load: () => import('./dashboard/dashboard').then((m) => m.DashboardExample) },
  tasks: { load: () => import('./tasks/tasks').then((m) => m.TasksExample) },
};

export function findExampleApp(name: string): ExampleApp | undefined {
  return Object.hasOwn(EXAMPLE_APPS, name) ? EXAMPLE_APPS[name] : undefined;
}
