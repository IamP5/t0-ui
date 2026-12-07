import { DestroyRef, Injectable, type Signal, inject, signal } from '@angular/core';
import { createLocalStorage, createPreference } from '@ui-sdk/core';
import { PACKAGE_MANAGERS, type PackageManager } from '../content/types';

/** Upstream's `installationType`: the Command and Manual tabs of an installation section. */
export const INSTALL_TYPES = ['cli', 'manual'] as const;
export type InstallType = (typeof INSTALL_TYPES)[number];

export const PACKAGE_MANAGER_KEY = 't0-package-manager';
export const INSTALL_TYPE_KEY = 't0-install-type';

export interface Choice<Value extends string> {
  readonly value: Signal<Value>;
  /** Keeps the choice and saves it. A value outside the list changes nothing. */
  set(value: string | null): void;
}

// The app renders in the browser only, so the saved value is read here, before the first block
// draws, and no block ever shows the default first. `usePreference` would show the default for one
// render, because it waits for a server's HTML to hydrate.
function choice<const Value extends string>(values: readonly Value[], defaultValue: NoInfer<Value>, key: string): Choice<Value> {
  const preference = createPreference({ values, defaultValue, attribute: `data-${key}`, storage: createLocalStorage(key) });
  const value = signal(preference.get().value);
  inject(DestroyRef).onDestroy(preference.subscribe(() => value.set(preference.get().value)));
  return {
    value: value.asReadonly(),
    set: (next) => {
      if (next !== null) preference.set(next as Value);
    },
  };
}

/** The choices every code block of the site shares, kept in localStorage. When storage is blocked they last until the page reloads. */
@Injectable({ providedIn: 'root' })
export class CodePreferences {
  readonly packageManager: Choice<PackageManager> = choice(PACKAGE_MANAGERS, 'pnpm', PACKAGE_MANAGER_KEY);
  readonly installType: Choice<InstallType> = choice(INSTALL_TYPES, 'cli', INSTALL_TYPE_KEY);
}
