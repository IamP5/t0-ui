import type { Type } from '@angular/core';

export interface ExampleApp {
  /** A dynamic import, so each app ships in its own chunk. */
  readonly load: () => Promise<Type<unknown>>;
}

/** The apps of upstream's app/(app)/examples, by the `:name` of /examples/:name. One line each. */
export const EXAMPLE_APPS: Record<string, ExampleApp> = {
  authentication: { load: () => import('./authentication/authentication').then((m) => m.AuthenticationExample) },
  playground: { load: () => import('./playground/playground').then((m) => m.PlaygroundExample) },
  rtl: { load: () => import('./rtl/rtl').then((m) => m.RtlExample) },
};
