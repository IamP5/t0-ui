---
title: Theme Switch
description: A button that switches between light and dark, and opens the new theme as a circle from where you press.
---

::preview name="theme-switch"

## Installation

:::code-tabs

:::tab value="cli" label="Command"

```bash
npx shadcn@4.24.1 add @t0/theme-switch
```

:::

:::tab value="manual" label="Manual"

:::steps

::step Install the following dependencies:

```bash
npm install @ui-sdk/angular@0.1.0-beta.25 @ui-sdk/core@0.1.0-beta.25 clsx tailwind-merge
```

::step Install the required t0-ui dependencies:

```bash
npx shadcn@4.24.1 add @t0/button @t0/flip
```

::step Copy and paste the following code into your project.

::source name="theme-switch" title="components/ui/theme-switch/theme-switch.ts"

::step Update the import paths to match your project setup.

:::

:::

:::

## Usage

```ts
import { ThemeSwitch, type ThemeMode } from '@/components/ui/theme-switch/theme-switch';
```

```angular-html
<button t0ThemeSwitch [(mode)]="mode"></button>
```

`mode` is the theme the page shows now, and `(modeChange)` asks for the other one. The switch does not store the theme and does not put it on the page. Your code does both.

## Whole page

Create a color scheme and mirror it onto `<html>`, as [Dark mode](/docs/dark-mode/angular) says. Then bind the switch to it:

```ts title="src/app/mode-toggle.ts"
import { Component } from '@angular/core';
import { usePreference } from '@ui-sdk/angular/preferences';
import { ThemeSwitch } from '@/components/ui/theme-switch/theme-switch';
import { colorScheme } from './color-scheme';

@Component({
  selector: 'app-mode-toggle',
  imports: [ThemeSwitch],
  template: `
    <button
      t0ThemeSwitch
      [mode]="scheme().resolved === 'dark' ? 'dark' : 'light'"
      (modeChange)="colorScheme.set($event)"
    ></button>
  `,
})
export class ModeToggle {
  protected readonly colorScheme = colorScheme;
  protected readonly scheme = usePreference(colorScheme);
}
```

A press chooses light or dark and leaves `system`. To offer `system` too, use a menu or a [segmented control](/docs/components/segmented-control) in its place.

## Motion

The new theme opens as a circle from the place of the click. A press with the keyboard opens it from the middle of the button. Until the circle has opened the page takes no clicks. A key still works, and a second press opens a new circle at once.

The change is drawn by the browser's view transitions. `(modeChange)` runs inside one, and the app is rendered after it, so change the theme in the listener and not after a request.

With reduced motion, with the motion level at `none`, and in a browser without view transitions, the theme changes at once.

## Variants and Sizes

`variant` takes the variants of [Button](/docs/components/button), and `size` its icon sizes.

::preview name="theme-switch-sizes"

## Accessibility

- The switch is a toggle button named "Dark mode", pressed while the theme is dark. A screen reader reads the state, so keep the name the same in both.
- Set `aria-label` to give it a name in another language.

## API Reference

### ThemeSwitch

The `t0ThemeSwitch` component goes on an empty `button` element. It draws its own sun and moon, which do not follow `iconLibrary` in `components.json`.

| Input                   | Type                                                                          | Default     |
| ----------------------- | ----------------------------------------------------------------------------- | ----------- |
| `mode`                  | `"light" \| "dark"`                                                           | required    |
| `variant`               | `"default" \| "secondary" \| "outline" \| "ghost" \| "destructive" \| "link"` | `"outline"` |
| `size`                  | `"icon" \| "icon-xs" \| "icon-sm" \| "icon-lg"`                               | `"icon"`    |
| `disabled`              | `boolean`                                                                     | `false`     |
| `focusableWhenDisabled` | `boolean`                                                                     | `false`     |
| `class`                 | `string`                                                                      | -           |

| Output         | Type                |
| -------------- | ------------------- |
| `(modeChange)` | `"light" \| "dark"` |
