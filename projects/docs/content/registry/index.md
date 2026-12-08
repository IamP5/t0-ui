---
title: Introduction
description: Run your own code registry.
---

You can use the `shadcn` CLI to run your own code registry. Running your own registry allows you to distribute your custom components, hooks, pages, config, rules and other files to any project.

t0-ui is one such registry. It serves Angular components, themes, helpers and blocks in shadcn's registry format, and the shadcn CLI installs them under the `@t0` namespace. These pages show how this repo builds and serves that registry, and how the same format works for a registry of your own.

:::callout
**Note:** The registry format works with any project type and any framework, and is not limited to React. The t0 registry holds Angular code.
:::

Ready to look inside? In the next section, we'll walk through how this registry is set up, from the files an item is made of to the commands that build, serve and test it.

<div class="mt-6 grid gap-4 sm:grid-cols-2"><a data-not-typeset href="/docs/registry/getting-started" class="flex w-full flex-col items-start gap-1 rounded-2xl bg-surface p-6 text-sm text-surface-foreground transition-colors hover:bg-surface/80 sm:p-10 md:p-6"><div class="font-medium">Getting Started</div><div class="text-muted-foreground">Set up and build your own registry</div></a><a data-not-typeset href="/docs/registry/namespace" class="flex w-full flex-col items-start gap-1 rounded-2xl bg-surface p-6 text-sm text-surface-foreground transition-colors hover:bg-surface/80 sm:p-10 md:p-6"><div class="font-medium">Namespaces</div><div class="text-muted-foreground">Configure registries with namespaces</div></a><a data-not-typeset href="/docs/registry/authentication" class="flex w-full flex-col items-start gap-1 rounded-2xl bg-surface p-6 text-sm text-surface-foreground transition-colors hover:bg-surface/80 sm:p-10 md:p-6"><div class="font-medium">Authentication</div><div class="text-muted-foreground">Secure your registry with authentication</div></a><a data-not-typeset href="/docs/registry/examples" class="flex w-full flex-col items-start gap-1 rounded-2xl bg-surface p-6 text-sm text-surface-foreground transition-colors hover:bg-surface/80 sm:p-10 md:p-6"><div class="font-medium">Examples</div><div class="text-muted-foreground">Browse example registry items</div></a><a data-not-typeset href="/docs/registry/registry-json" class="flex w-full flex-col items-start gap-1 rounded-2xl bg-surface p-6 text-sm text-surface-foreground transition-colors hover:bg-surface/80 sm:p-10 md:p-6"><div class="font-medium">Schema</div><div class="text-muted-foreground">Schema specification for registry.json</div></a></div>
