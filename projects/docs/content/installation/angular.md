---
title: Angular
description: Install and configure t0-ui for Angular.
---

:::callout variant="info"
The commands below install from `<registry-url>`, the site that serves the t0-ui registry.
:::

Choose the setup that matches your starting point.

<div class="mt-6 grid gap-4 sm:grid-cols-3 sm:gap-6"><a data-not-typeset href="#use-create" class="flex w-full flex-col items-start gap-1 rounded-2xl bg-surface p-6 text-sm text-surface-foreground transition-colors hover:bg-surface/80 sm:p-10 md:p-6"><div class="font-medium">Use Create</div><div class="leading-relaxed text-muted-foreground">Build your theme and get the command that installs it.</div></a><a data-not-typeset href="#use-the-cli" class="flex w-full flex-col items-start gap-1 rounded-2xl bg-surface p-6 text-sm text-surface-foreground transition-colors hover:bg-surface/80 sm:p-10 md:p-6"><div class="font-medium">Use the CLI</div><div class="leading-relaxed text-muted-foreground">Scaffold a new Angular app directly from the terminal.</div></a><a data-not-typeset href="#existing-project" class="flex w-full flex-col items-start gap-1 rounded-2xl bg-surface p-6 text-sm text-surface-foreground transition-colors hover:bg-surface/80 sm:p-10 md:p-6"><div class="font-medium">Existing Project</div><div class="leading-relaxed text-muted-foreground">Configure t0-ui manually in an existing Angular app.</div></a></div>

## Use Create

:::steps

### Build Your Theme

Open [Create](/create) and build your theme visually. Choose a style, a base color, an accent, a radius, fonts, shadows, tracking and a motion level.

<a data-not-typeset href="/create" class="mt-6 inline-flex h-8 shrink-0 items-center justify-center gap-1.5 rounded-lg border border-transparent bg-primary px-3 text-sm font-medium whitespace-nowrap text-primary-foreground outline-none select-none hover:bg-primary/80 focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50">
Open Create
</a>

### Create the App

Create the app and add the path alias to `tsconfig.json`, as the first two steps of [Use the CLI](#use-the-cli) show. In an app you already have, follow the first two steps of [Existing Project](#existing-project).

### Run the Command

Click **Get Code** in Create and run the command it shows in your app. It takes the place of the `init` item, and sets the app up with the style, the icon library, the theme and the fonts you chose. It replaces `src/styles.css`, so move any styles you need to keep into another file first.

```bash
npx shadcn@4.24.1 add "<registry-url>/r/init?preset=t0001000082" --overwrite
```

### Change the Theme Later

When your theme changes one of the base color, the accent or the motion level from the default, Create also gives you a command that installs the theme alone, such as:

```bash
npx shadcn@4.24.1 add <registry-url>/r/theme-blue.json
```

For any other theme, Create gives you the CSS to paste into `src/styles.css` instead.

:::

## Use the CLI

:::steps

### Create Project

Run the Angular CLI to scaffold a new app with Tailwind CSS:

```bash
npx @angular/cli@22.3.0 new my-app --style=tailwind --ssr=false
```

### Edit tsconfig.json file

Add the `@/*` alias to the `compilerOptions` of `tsconfig.json`:

```json title="tsconfig.json" {3} showLineNumbers
{
  "compilerOptions": {
    "paths": { "@/*": ["./src/*"] }
  }
}
```

### Run the CLI

Add the `init` item. It writes `components.json`, `src/styles.css` with the default theme, the motion and typeset styles, and the `cn` helper in `src/app/lib/utils.ts`. It replaces `src/styles.css`, so move any styles you need to keep into another file first.

```bash
npx shadcn@4.24.1 add <registry-url>/r/init.json --overwrite
```

### Add Components

Add the `Button` component to your project:

```bash
npx shadcn@4.24.1 add @t0/button
```

The command above will add the `Button` component to `src/app/components/ui/button/button.ts`. You can then import it like this:

```ts showLineNumbers title="src/app/app.ts"
import { Component } from '@angular/core';
import { Button } from '@/app/components/ui/button/button';

@Component({
  selector: 'app-root',
  imports: [Button],
  template: `
    <div class="flex min-h-svh flex-col items-center justify-center">
      <button t0Button>Click me</button>
    </div>
  `,
})
export class App {}
```

The public registry at `https://t0-ui.dev` is listed in shadcn's [registry directory](https://ui.shadcn.com/docs/directory), so the CLI also resolves `@t0` in a project whose `components.json` has no `@t0` entry. It then installs the default style, rhea, with Lucide icons. Run the `init` item first all the same: the components need the theme, the styles and the `cn` helper it writes.

:::

## Existing Project

:::steps

### Add Tailwind CSS

If your project already has Tailwind CSS 4 configured, skip this step. Otherwise follow the [Tailwind CSS guide for Angular](https://tailwindcss.com/docs/installation/framework-guides/angular). An app made with `--style=tailwind` has the same setup: the `tailwindcss`, `@tailwindcss/postcss` and `postcss` packages, and a `.postcssrc.json` file:

```json title=".postcssrc.json"
{
  "plugins": {
    "@tailwindcss/postcss": {}
  }
}
```

### Edit tsconfig.json file

If your project already has the `@/*` alias configured, skip this step.

```json title="tsconfig.json" {3} showLineNumbers
{
  "compilerOptions": {
    "paths": { "@/*": ["./src/*"] }
  }
}
```

### Run the CLI

Add the `init` item to set up t0-ui in your project. It replaces `src/styles.css`, so move any styles you need to keep into another file first.

```bash
npx shadcn@4.24.1 add <registry-url>/r/init.json --overwrite
```

### Add Components

You can now start adding components to your project.

```bash
npx shadcn@4.24.1 add @t0/button
```

The command above will add the `Button` component to your project. You can then import it like this:

```ts showLineNumbers title="src/app/app.ts"
import { Component } from '@angular/core';
import { Button } from '@/app/components/ui/button/button';

@Component({
  selector: 'app-root',
  imports: [Button],
  template: `<button t0Button>Click me</button>`,
})
export class App {}
```

:::
