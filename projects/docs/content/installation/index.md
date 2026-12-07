---
title: Installation
description: How to add t0-ui to an Angular app with the shadcn CLI.
---

:::callout variant="info"
The registry is not deployed yet. Serve it from a clone of the repo with `pnpm registry:build` and `pnpm start`, and use `http://localhost:4200` as the registry URL below.
:::

t0-ui is a registry in the shadcn format. The shadcn CLI copies each component into your app, and from then on the file is yours to edit.

## Requirements

Your app needs Angular 21 or later and Tailwind CSS 4.

## Set up the app

:::steps

::step Add the path alias

Add the alias to `compilerOptions` in `tsconfig.json`:

```json title="tsconfig.json"
"paths": { "@/*": ["./src/*"] }
```

::step Add the styles and the theme

This command replaces `src/styles.css`, so move any styles you need to keep into another file first.

```bash
npx shadcn@4.24.1 add <registry-url>/r/init.json --overwrite
```

::step Add components

Add components by name:

```bash
npx shadcn@4.24.1 add @t0/button @t0/dialog
```

:::

## Use a component

Import the class from the copied file:

```ts
import { Component } from '@angular/core';
import { Button } from '@/app/components/ui/button/button';

@Component({
  selector: 'app-save-button',
  imports: [Button],
  template: `<button t0Button variant="outline">Save</button>`,
})
export class SaveButton {}
```

## Theme

Open [Create](/create) to pick a base color, accent, radius, fonts, shadow, tracking and motion level. The page shows the result on live components and gives you the CSS to paste into `src/styles.css`.
