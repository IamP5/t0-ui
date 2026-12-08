---
title: Angular
description: Adding dark mode to your Angular app.
---

The theme switches on a `.dark` class: `src/styles.css` declares `@custom-variant dark (&:is(.dark *))` and sets the dark tokens under `.dark`. This guide keeps the user's choice with `createColorScheme` from ui-sdk and puts the class on `<html>`.

## Create a color scheme

`createColorScheme` holds a choice of `light`, `dark` or `system`, follows the browser's preference for `system`, and keeps the choice in local storage between visits.

```ts title="src/app/color-scheme.ts" showLineNumbers
import { createColorScheme, createLocalStorage } from '@ui-sdk/core';

export const colorScheme = createColorScheme({
  storage: createLocalStorage('color-scheme'),
  global: true,
});

/** The theme switches on `.dark`, so mirror the scheme that shows onto `<html>`. Returns the cleanup. */
export function mirrorDarkClass(root: HTMLElement = document.documentElement): () => void {
  const apply = ({ resolved }: { resolved: 'light' | 'dark' | 'unknown' }) => {
    if (resolved !== 'unknown') root.classList.toggle('dark', resolved === 'dark');
  };
  apply(colorScheme.get());
  return colorScheme.subscribe(apply);
}
```

`resolved` is the scheme that shows: the choice, or the browser's preference when the choice is `system`. With `global: true`, ui-sdk also writes the choice to `data-color-scheme` on `<html>`.

## Wrap your root layout

Add `uiPreferences` to your root component and start mirroring the class.

```ts {2-3,8,10,15,17-19} title="src/app/app.ts" showLineNumbers
import { Component, DestroyRef, inject } from '@angular/core';
import { Preferences } from '@ui-sdk/angular/preferences';
import { colorScheme, mirrorDarkClass } from './color-scheme';
import { ModeToggle } from './mode-toggle';

@Component({
  selector: 'app-root',
  imports: [ModeToggle, Preferences],
  template: `
    <div uiPreferences [preferences]="[colorScheme]"></div>
    <app-mode-toggle />
  `,
})
export class App {
  protected readonly colorScheme = colorScheme;

  constructor() {
    inject(DestroyRef).onDestroy(mirrorDarkClass());
  }
}
```

`uiPreferences` gets `display: contents`. Because the scheme is global, it needs no content of its own.

To read the scheme in a template, call `usePreference(colorScheme)` from `@ui-sdk/angular/preferences` in a field initializer. It returns a signal of `{ value, system, resolved }`.

## Apply the scheme before first paint

The app sets the class once Angular runs. Without server rendering, add this script to the `<head>` of `src/index.html`, so a dark page does not flash light on load. Keep the key the same as in `createLocalStorage`.

```html title="src/index.html" showLineNumbers
<script>
  (function () {
    var value = null;
    try {
      value = localStorage.getItem('color-scheme');
    } catch (e) {}
    if (value !== 'light' && value !== 'dark') value = 'system';
    var dark =
      value === 'dark' ||
      (value === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches);
    document.documentElement.setAttribute('data-color-scheme', value);
    if (dark) document.documentElement.classList.add('dark');
  })();
</script>
```

With server rendering, `uiPreferences` renders an inline script that applies the saved value as the page loads. It writes `data-color-scheme`, not the class, so either keep this script or style dark mode by the attribute.

## Add a mode toggle

Place a mode toggle on your site to toggle between light and dark mode.

```ts title="src/app/mode-toggle.ts" showLineNumbers
import { Component } from '@angular/core';
import { LucideMoon, LucideSun } from '@lucide/angular';
import { Menu, MenuContent, MenuItem, MenuTrigger } from '@/components/ui/dropdown-menu/dropdown-menu';
import { colorScheme } from './color-scheme';

@Component({
  selector: 'app-mode-toggle',
  imports: [LucideMoon, LucideSun, Menu, MenuContent, MenuItem, MenuTrigger],
  template: `
    <ng-container t0Menu>
      <button t0MenuTrigger variant="outline" size="icon" class="relative">
        <svg lucideSun class="h-[1.2rem] w-[1.2rem] scale-100 rotate-0 transition-all dark:scale-0 dark:-rotate-90" />
        <svg lucideMoon class="absolute h-[1.2rem] w-[1.2rem] scale-0 rotate-90 transition-all dark:scale-100 dark:rotate-0" />
        <span class="sr-only">Toggle theme</span>
      </button>
      <div t0MenuContent align="end">
        <div t0MenuItem value="light" (select)="colorScheme.set('light')">Light</div>
        <div t0MenuItem value="dark" (select)="colorScheme.set('dark')">Dark</div>
        <div t0MenuItem value="system" (select)="colorScheme.set('system')">System</div>
      </div>
    </ng-container>
  `,
})
export class ModeToggle {
  protected readonly colorScheme = colorScheme;
}
```

This site does the same with one button: it calls `colorScheme.set()` with the scheme that is not showing, and binds the <kbd>D</kbd> key to it.
