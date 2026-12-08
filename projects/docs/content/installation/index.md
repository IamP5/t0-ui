---
title: Installation
description: How to add t0-ui to an Angular app with the shadcn CLI.
---

<div data-slot="alert" role="note" class="not-typeset relative mt-6 mb-6 grid w-auto gap-0.5 rounded-2xl border border-emerald-600 bg-emerald-100 px-4 py-3 text-left text-sm text-surface-foreground md:-mx-1 dark:border-emerald-400 dark:bg-emerald-900 **:[a]:font-medium **:[a]:underline **:[a]:decoration-current/30 **:[a]:hover:decoration-current"><div data-slot="alert-description" class="grid justify-items-start gap-1 text-sm text-balance text-card-foreground/80 md:text-pretty [&_p]:leading-relaxed"><p><strong>Recommended for new projects:</strong> Use <a href="/create">Create</a> to build your theme visually, preview it, and generate the right setup command for your Angular app.</p></div></div>

Choose the setup that matches your starting point.

<div class="mt-6 grid gap-4 sm:grid-cols-3 sm:gap-6"><a data-not-typeset href="#use-create" class="flex w-full flex-col items-start gap-1 rounded-2xl bg-surface p-6 text-sm text-surface-foreground transition-colors hover:bg-surface/80 sm:p-10 md:p-6"><div class="font-medium">Use Create</div><div class="leading-relaxed text-muted-foreground">Build your theme visually and get its setup command.</div></a><a data-not-typeset href="#use-the-cli" class="flex w-full flex-col items-start gap-1 rounded-2xl bg-surface p-6 text-sm text-surface-foreground transition-colors hover:bg-surface/80 sm:p-10 md:p-6"><div class="font-medium">Use the CLI</div><div class="leading-relaxed text-muted-foreground">Scaffold a new Angular app directly from the terminal.</div></a><a data-not-typeset href="#existing-project" class="flex w-full flex-col items-start gap-1 rounded-2xl bg-surface p-6 text-sm text-surface-foreground transition-colors hover:bg-surface/80 sm:p-10 md:p-6"><div class="font-medium">Existing Project</div><div class="leading-relaxed text-muted-foreground">Add t0-ui to an app you already created.</div></a></div>

## Use Create

Build your theme visually, preview your choices on live components, and get its setup command or its CSS.

<a data-not-typeset href="/create" class="mt-6 inline-flex h-7 shrink-0 items-center justify-center gap-1 rounded-[min(var(--radius-md),12px)] border border-transparent bg-primary px-2.5 text-[0.8rem] font-medium whitespace-nowrap text-primary-foreground outline-none select-none hover:bg-primary/80 focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50">Open Create</a>

Available for Angular 21 or later with Tailwind CSS 4.

## Use the CLI

Use the Angular CLI to scaffold a new app directly from the terminal:

```bash
npx @angular/cli@22.3.0 new my-app --style=tailwind --ssr=false
```

Then add the path alias and the `init` item, as the [Angular](/docs/installation/angular#use-the-cli) guide shows.

## Existing Project

The [Angular](/docs/installation/angular#existing-project) guide includes an `Existing Project` section with the manual setup steps.

Pick a guide below and follow that path.

## Choose Your Framework

t0-ui is written for Angular. To copy the files by hand instead of with the CLI, follow the manual guide.

<div class="mt-8 grid gap-4 sm:grid-cols-2 sm:gap-6"><a data-not-typeset href="/docs/installation/angular" class="flex w-full flex-col items-center rounded-2xl bg-surface p-6 text-surface-foreground transition-colors hover:bg-surface/80 sm:p-10"><svg role="img" viewBox="0 0 250 250" xmlns="http://www.w3.org/2000/svg" class="h-10 w-10" fill="currentColor" fill-rule="evenodd"><title>Angular</title><path d="M125 30 31.9 63.2l14.2 123.1L125 230l78.9-43.7 14.2-123.1L125 30Zm0 22.1-58.2 130.5h21.7l11.7-29.2h49.4l11.7 29.2H183L125 52.1Zm17 83.3h-34l17-40.9 17 40.9Z"/></svg><p class="mt-2 font-medium">Angular</p></a><a data-not-typeset href="/docs/installation/manual" class="flex w-full flex-col items-center rounded-2xl bg-surface p-6 text-surface-foreground transition-colors hover:bg-surface/80 sm:p-10"><svg role="img" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg" class="h-10 w-10" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><title>Manual</title><path d="m16 18 6-6-6-6"/><path d="m8 6-6 6 6 6"/></svg><p class="mt-2 font-medium">Manual</p></a></div>
