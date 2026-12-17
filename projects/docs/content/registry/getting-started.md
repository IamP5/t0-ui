---
title: Getting Started
description: Learn how to get setup and run your own component registry.
---

This guide walks through how this repo sets up and runs the t0 registry. It assumes you have cloned the repo and run `pnpm install`. The same steps, done by hand, set up a registry of your own.

**The shadcn CLI can turn a public GitHub repository into a registry when a `registry.json` file sits at its root. t0 is not installed that way:** its `registry.json` is generated at build time and is not committed, so install from the served registry instead.

shadcn's [registry template](https://github.com/shadcn-ui/registry-template) is a Next.js starting point for a new registry. This repo is the Angular counterpart: an Angular docs app that also serves the registry.

## Requirements

You are free to design and publish your custom registry as you see fit. The only requirement is that your registry catalog and registry items must conform to the [registry schema specification](/docs/registry/registry-json) and [registry-item schema specification](/docs/registry/registry-item-json).

A registry can be built with any framework that serves JSON over HTTP. t0's is a set of static JSON files that the Angular docs app serves from `projects/docs/public`, so any static host can serve it too.

## registry.json

The `registry.json` is the entry point for the registry. It contains the registry's name, homepage, and defines all the items present in the registry.

Your registry must have this file (or JSON payload) present at the root of the registry endpoint. The registry endpoint is the URL where your registry is hosted. t0 serves it at `/r/registry.json`.

In this repo you do not write `registry.json` by hand. `pnpm registry:build` generates it from the source tree with `scripts/registry-manifest.ts`. Here is the file it writes, cut to its first `registry:ui` item:

```json title="registry.json" showLineNumbers
{
  "$schema": "https://ui.shadcn.com/schema/registry.json",
  "name": "t0",
  "homepage": "<registry-url>",
  "items": [
    {
      "name": "accordion",
      "type": "registry:ui",
      "title": "Accordion",
      "description": "Stacked headings that expand and collapse their panels, with animated height.",
      "dependencies": [
        "@lucide/angular@^1.88.0",
        "@ui-sdk/angular@0.1.0-beta.25",
        "@ui-sdk/core@0.1.0-beta.25",
        "clsx@^2.1.1"
      ],
      "registryDependencies": ["<registry-url>/r/utils.json"],
      "files": [
        {
          "path": "projects/registry/src/ui/accordion/accordion.ts",
          "type": "registry:ui",
          "target": "@ui/accordion/accordion.ts"
        }
      ]
    }
  ]
}
```

The `homepage` and every URL in the file come from `T0_REGISTRY_URL`, which defaults to `http://localhost:4200`.

## Structure your registry

You can structure a source registry in one of two ways:

- Define all items in a single root `registry.json`.
- Use a root `registry.json` with `include` to compose multiple `registry.json` files.

t0 keeps its source as folders instead, and the generator turns each folder into items of one type:

| Folder                                  | Item type                                                         |
| --------------------------------------- | ----------------------------------------------------------------- |
| `projects/registry/src/ui/<name>/`      | `registry:ui`                                                     |
| `projects/registry/src/lib/<name>.ts`   | `registry:lib`, or `registry:hook` when the name starts with `use-` |
| `projects/registry/src/components/<name>.ts` | `registry:component`                                         |
| `projects/registry/src/examples/<name>.ts` | `registry:example`                                             |
| `projects/registry/src/blocks/<name>/`  | `registry:block`                                                  |
| `packages/theme` presets                | `registry:theme`                                                  |

Four more items, `init`, `skill`, `motion` and `typeset`, are `registry:item` items that the generator writes itself.

### Option A: Single registry.json

This is the shape the generator writes: one `registry.json` at the root of the repo, with every item in its `items` array. It must conform to the [registry schema specification](/docs/registry/registry-json), and `pnpm registry:build` checks that with `shadcn registry validate` before it builds.

### Option B: Using include

For larger hand-written registries, the CLI can compose a source registry from several `registry.json` files listed under `include`, each with file paths relative to itself.

t0 does not use `include`. Its folders play that part, and the file the generator writes is already one flat list.

## Add an item

### Create a UI component

An item starts as a folder under `projects/registry/src/ui`, named after the item. Here is the whole of `skeleton`:

```ts title="projects/registry/src/ui/skeleton/skeleton.ts" showLineNumbers
import { Directive, computed, input } from '@angular/core';
import type { ClassValue } from 'clsx';
import { cn, override } from '@/lib/utils';

export type SkeletonVariant = 'pulse' | 'shimmer';

// `shimmer` draws a band over text in the color of the text. Here the text has no color and the band fills the box.
const SHIMMER =
  'shimmer bg-clip-border text-transparent [--shimmer-color:--alpha(var(--background)/80%)] dark:[--shimmer-color:--alpha(var(--foreground)/12%)]';

@Directive({
  selector: '[t0Skeleton]',
  host: { 'data-slot': 'skeleton', '[attr.data-variant]': 'variant()', '[class]': 'classes()' },
})
export class Skeleton {
  readonly variant = input<SkeletonVariant>('pulse');
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  protected readonly classes = computed(() =>
    override(cn('cn-skeleton', this.variant() === 'shimmer' ? SHIMMER : 'motion-pulse'), this.userClass()),
  );
}
```

`cn-skeleton` is a name. Each style file says what it draws, and the build writes that in its place.

Next to it, `skeleton.meta.json` gives the item its title and description:

```json title="projects/registry/src/ui/skeleton/skeleton.meta.json" showLineNumbers
{
  "title": "Skeleton",
  "description": "A placeholder that shows where content will be while it loads."
}
```

:::callout
**Note:** The build ships every file in the folder except `*.spec.ts` files and the `.meta.json` file. It also needs a demo at `projects/docs/src/app/examples/<name>-demo.ts`, which the agent guide quotes, and fails without one.
:::

```txt
projects/registry/src/ui
└── skeleton
    ├── skeleton.meta.json
    ├── skeleton.spec.ts
    ├── skeleton.ts
    └── skeleton.verify.spec.ts
```

### Add the item to the registry

In a hand-written registry you would now add an item definition to `registry.json`. Here the generator writes it from the folder:

```json title="registry.json" showLineNumbers {2-5}
{
  "name": "skeleton",
  "type": "registry:ui",
  "title": "Skeleton",
  "description": "A placeholder that shows where content will be while it loads.",
  "dependencies": ["clsx@^2.1.1"],
  "registryDependencies": ["<registry-url>/r/utils.json"],
  "files": [
    {
      "path": "projects/registry/src/ui/skeleton/skeleton.ts",
      "type": "registry:ui",
      "target": "@ui/skeleton/skeleton.ts"
    }
  ]
}
```

The `name` comes from the folder and the `title` and `description` from the `.meta.json` file. The rest comes from the imports:

- An npm import becomes a `dependencies` entry, with the version from the root `package.json`. `@angular/*`, `rxjs` and `tslib` are left out, because every Angular app has them.
- An import of `@/lib/<name>`, `@/components/ui/<name>/<name>` or `@/components/<name>` becomes a `registryDependencies` entry: the URL of that item.
- Each file gets a `target` under the `@ui/`, `@lib/` or `@components/` placeholder, so it installs into the folders the user's `components.json` names.

To check one item without writing anything, build it in memory:

```bash
pnpm registry:dry skeleton
```

You can read more about the registry item schema and file types in the [registry item schema docs](/docs/registry/registry-item-json).

## Serve your registry

You can serve a registry as static JSON files or from dynamic route handlers. t0 uses static files.

### Option A: Static JSON files

Run the build command to generate the registry JSON files.

```bash
pnpm registry:build
```

It writes `registry.json`, validates it, and runs `shadcn build` on it. `shadcn build` reads each file's source into the item's `content` and writes one JSON file per item, plus `registry.json`, to `projects/docs/public/r`. The build then writes the agent guide to `projects/docs/public/llms.txt`.

:::callout
**Note:** `shadcn build` writes to `public/r` by default. `pnpm registry:build` passes `--output projects/docs/public/r`, and takes `--out <dir>` to change it. See the [shadcn build command](/docs/cli#build) for more information.
:::

The docs app serves `projects/docs/public` as static files, so start it:

```bash
pnpm start
```

Your files will now be served at `http://localhost:4200/r/[NAME].json` eg. `http://localhost:4200/r/button.json`. The output is not committed, so build the registry again after a fresh clone or a change to an item.

### Option B: Dynamic route handlers

Upstream's guide serves the registry at request time with the loader APIs of `shadcn/registry`, from route handlers in a server framework. The docs app is a static Angular app with no server routes, so this repo does not do that.

**Content negotiation:** the CLI supports HTTP content negotiation, so one URL can serve HTML to a browser and JSON to the CLI. t0 does not use it, for the same reason.

#### Request headers

When the CLI makes a request to a registry, it sends the following headers:

- **User-Agent**: `shadcn`
- **Accept**: `application/vnd.shadcn.v1+json, application/json;q=0.9`

A server can check them to serve JSON to the CLI and HTML to a browser from the same URL.

#### Root hosting

With those headers, a server can answer the CLI at the root of a domain, so that `shadcn add https://ui.example.com` installs an item. That needs a server that varies its answer by header, and the static docs app cannot, so t0 serves its items only under `/r/`.

## Test your registry

After your registry is being served, test it with the same CLI commands that other developers will use.

### Using URL

Use the catalog URL for commands that discover items, like `list` and `search`. Use item URLs for commands that read or install a specific item, like `view` and `add`.

#### List items

Start by confirming that the registry catalog can be discovered.

```bash
npx shadcn@4.24.1 list http://localhost:4200/r/registry.json
```

#### Search items

Search the registry by query.

```bash
npx shadcn@4.24.1 search http://localhost:4200/r/registry.json --query button
```

#### View an item

Then view one registry item by name.

```bash
npx shadcn@4.24.1 view http://localhost:4200/r/button.json
```

#### Add an item

To test the install flow, run `add` from an Angular app where you want to install the item. Add `--dry-run` to list the files and dependencies without writing them.

```bash
npx shadcn@4.24.1 add http://localhost:4200/r/button.json
```

### Using namespace

#### Add the registry

You can also test your registry with a namespace. From a project with a `components.json` file, add your registry URL template to the project. The [`init` item](/docs/installation/angular) already writes this entry.

```bash
npx shadcn@4.24.1 registry add @t0=http://localhost:4200/r/styles/{style}/{name}.json
```

The `{name}` placeholder must resolve to an item JSON file. For example, `@t0/button` resolves to `http://localhost:4200/r/styles/ui-sdk-rhea/button.json`. The catalog is still served separately at `http://localhost:4200/r/registry.json`.

#### List items

Then list the items in your registry.

```bash
npx shadcn@4.24.1 list @t0
```

#### Search items

Search the registry by query.

```bash
npx shadcn@4.24.1 search @t0 --query button
```

#### View an item

View one registry item by name.

```bash
npx shadcn@4.24.1 view @t0/button
```

#### Add an item

To test the install flow, run `add` from a project where you want to install the item.

```bash
npx shadcn@4.24.1 add @t0/button
```

`pnpm registry:check` runs the whole flow: it creates a fresh Angular app, serves a fresh build of the registry, installs `init`, a theme, four components and the agent skill into the app, and builds it. With `--preset <code>` it sets the app up from a code of [Create](/create) instead. It needs network access.

See the [Namespaced Registries](/docs/registry/namespace) docs for more information.

## Publish your registry

To make your registry available to other developers, publish your project to a public URL. Once deployed, users can install items directly from item URLs, or they can add your registry as a namespace in their project.

For t0, build the registry for the URL it will be served from, then build the docs app, which copies `projects/docs/public` into its output:

```bash
T0_REGISTRY_URL=https://example.com pnpm registry:build
pnpm build
```

### Share namespace setup instructions

If you want users to install items with a namespace like `@t0/button`, tell them to add your registry URL template to their project. The CLI replaces `{name}` with the item name and `{style}` with the style of `components.json`.

The template must resolve to item JSON files. For example, `@t0/button` resolves to `<registry-url>/r/styles/ui-sdk-rhea/button.json`. The registry catalog is still served separately at `<registry-url>/r/registry.json`.

They can add the namespace with the CLI.

```bash
npx shadcn@4.24.1 registry add @t0=<registry-url>/r/styles/{style}/{name}.json
```

Or they can add it manually under the `registries` field in their `components.json` file.

```json title="components.json" showLineNumbers
{
  "registries": {
    "@t0": "<registry-url>/r/styles/{style}/{name}.json"
  }
}
```

The `init` item writes this entry for them. Users can then consume items from your registry by namespace.

```bash
npx shadcn@4.24.1 add @t0/button
```

### Add your namespace to the registry index

If your registry is open source and publicly available, you can submit your namespace to shadcn's official registry index, so that users can add your namespace by name instead of pasting the full URL template. See upstream's [Registry Directory](https://ui.shadcn.com/docs/registry/registry-index) docs for the requirements.

The public t0 registry, `https://t0-ui.dev`, is in the index as `@t0`. In a project with no `@t0` entry, the CLI looks the namespace up there and writes `https://t0-ui.dev/r/{name}.json`, the default style, into `components.json`. The `init` item writes the address of the chosen style instead, and an entry in `components.json` takes precedence over the index. A registry you build for another address is not in the index, so its users add it with the URL template as shown above.

## Guidelines

Here are the rules this repo follows when building items for the registry.

- Place each component in `projects/registry/src/ui/[NAME]`, with `[NAME].ts` and `[NAME].meta.json`. The item name is shadcn's name for the same component.
- Every item needs a `title` and a `description` in its `.meta.json` file. They help people and LLMs understand the item and its purpose.
- Import other items only as `@/components/ui/<name>/<name>`, `@/components/<name>`, `@/lib/<name>` or, in a block, `@/blocks/<file>`. The CLI rewrites these forms to the user's aliases, and the build turns them into `registryDependencies`. A relative import must stay inside the item's folder.
- Import only npm packages that the root `package.json` lists under `dependencies`. The build takes their versions from it and fails on any other package.
- Give each component a demo in `projects/docs/src/app/examples`, and run `pnpm verify <name>` before handing it off.
