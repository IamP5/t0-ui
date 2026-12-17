---
title: Changelog
description: Latest updates and announcements.
---

## December 2026 - AI Elements

[AI Elements](/docs/ai-elements) are 21 patterns for agentic interfaces, from Chat and Message to Reasoning, Tool, Plan and Terminal. Each one is a composition of components the registry already has, so there is nothing new to install: copy the pattern's code into your project.

Every pattern page shows how to render the parts of a `Chat` from the AI SDK's [`@ai-sdk/angular`](https://ai-sdk.dev/docs/getting-started/angular), and its demo streams a scripted conversation through that same `Chat`, with no model or API key.

```bash
npx shadcn@4.24.1 add @t0/trace @t0/message @t0/message-scroller
```

## December 2026 - t0-ui for Angular

Today, we are releasing t0-ui: shadcn/ui's components for Angular, built on ui-sdk and served as a registry in shadcn's format. You install them with the shadcn CLI, and the code is yours to change.

```bash
npx shadcn@4.24.1 add @t0/button
```

### Components

The registry holds 62 components, each named after shadcn's item for the same component. Behavior, keyboard support, focus and ARIA come from ui-sdk's primitives, and the classes follow shadcn's own.

- Every component is an Angular directive or component with signal inputs.
- Each part merges your `class` over its own, so a class you pass wins.
- Motion comes from one stylesheet of `motion-*` utilities, with a motion level you can set per theme.

Browse them on the [Components](/docs/components) page.

### Themes

Every theme is a registry item: the default, one for each base color, one for each accent and one for each motion level. [Create](/create) builds a theme from your choices and gives you one command that sets an app up with them, and the CSS.

```bash
npx shadcn@4.24.1 add @t0/theme-blue
```

### The registry

The registry is generated from the source tree and served as static files by these docs. `init` sets up an Angular app in one command, and `skill` gives your coding agent the conventions of the components it installs.

See [Installation](/docs/installation) to get started, and the [Registry](/docs/registry) docs for how the registry is built and served.
