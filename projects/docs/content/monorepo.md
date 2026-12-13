---
title: Monorepo
description: Using t0-ui components and the shadcn CLI in a monorepo.
---

The shadcn CLI understands a monorepo. When each workspace has a `components.json`, it installs the components, dependencies and registry dependencies to the correct paths and rewrites their imports for you.

:::callout
The layout on this page is checked with `npx shadcn@4.24.1 add --dry-run`, which lists where each file goes. Building an Angular app from it is not tested yet.
:::

## Getting started

:::steps

### Create a new monorepo project

`npx shadcn@4.24.1 init --monorepo` scaffolds React templates only, so t0-ui has no monorepo template. Create the two workspaces yourself: an Angular app in `apps/web`, and a shared package in `packages/ui` named `@workspace/ui`. Then give each workspace the `components.json` file that [Requirements](#requirements) shows.

### Add components to your project

To add components to your project, run the `add` command **in the path of your app**.

```bash
cd apps/web
```

```bash
npx shadcn@4.24.1 add @t0/button
```

The CLI will figure out what type of component you are adding and install the correct files to the correct path.

For example, `npx shadcn@4.24.1 add @t0/button` installs the button under `packages/ui/src/components/ui/button/`, and the `cn` and `override` helpers it imports under `packages/ui/src/lib/`.

### Importing components

You can import components from the `@workspace/ui` package as follows:

```ts
import { Button } from '@workspace/ui/components/ui/button/button';
```

You can also import the helpers from the `@workspace/ui` package.

```ts
import { cn } from '@workspace/ui/lib/utils';
```

:::

## File Structure

After you add a component from `apps/web`, the files are laid out like this:

```txt
apps
└── web         # Your app goes here.
    ├── src
    │   └── app
    │       └── app.ts
    ├── components.json
    └── package.json
packages
└── ui          # Your components and dependencies are installed here.
    ├── src
    │   ├── components
    │   │   └── ui
    │   │       └── button
    │   │           └── button.ts
    │   ├── lib
    │   │   └── utils.ts
    │   └── styles.css
    ├── components.json
    └── package.json
package.json
pnpm-workspace.yaml
```

## Requirements

1. Every workspace must have a `components.json` file. A `package.json` file tells npm how to install the dependencies. A `components.json` file tells the CLI how and where to install components.
2. The `components.json` file must properly define aliases for the workspace. This tells the CLI how to import components, helpers, etc.

```json showLineNumbers title="apps/web/components.json"
{
  "$schema": "https://ui.shadcn.com/schema.json",
  "style": "ui-sdk-rhea",
  "rsc": false,
  "tsx": true,
  "tailwind": {
    "config": "",
    "css": "../../packages/ui/src/styles.css",
    "baseColor": "neutral",
    "cssVariables": true
  },
  "iconLibrary": "lucide",
  "aliases": {
    "components": "@/app/components",
    "hooks": "@/app/hooks",
    "lib": "@workspace/ui/lib",
    "utils": "@workspace/ui/lib/utils",
    "ui": "@workspace/ui/components/ui"
  },
  "registries": {
    "@t0": "<registry-url>/r/styles/{style}/{name}.json"
  }
}
```

```json showLineNumbers title="packages/ui/components.json"
{
  "$schema": "https://ui.shadcn.com/schema.json",
  "style": "ui-sdk-rhea",
  "rsc": false,
  "tsx": true,
  "tailwind": {
    "config": "",
    "css": "src/styles.css",
    "baseColor": "neutral",
    "cssVariables": true
  },
  "iconLibrary": "lucide",
  "aliases": {
    "components": "@workspace/ui/components",
    "utils": "@workspace/ui/lib/utils",
    "hooks": "@workspace/ui/hooks",
    "lib": "@workspace/ui/lib",
    "ui": "@workspace/ui/components/ui"
  },
  "registries": {
    "@t0": "<registry-url>/r/styles/{style}/{name}.json"
  }
}
```

3. Point the app's `lib` alias at the shared package, as above. The helpers are a `lib` item, so with `"lib": "@/app/lib"` the CLI writes them into the app while the button in `packages/ui` imports them from `@workspace/ui/lib/utils`.
4. Ensure you have the same `style`, `iconLibrary`, `baseColor` and `registries` in both `components.json` files.
5. **For Tailwind CSS v4, leave the `tailwind` config empty in the `components.json` file.**

By following these requirements, the CLI will be able to install ui components, libs and hooks to the correct paths and handle imports for you. The app resolves `@workspace/ui/*` through `paths` in its `tsconfig.json` or through the `exports` of the package.

:::callout
`package.json#imports` works well for package-local aliases inside a workspace, for example inside `packages/ui`. For shared workspace imports such as `@workspace/ui/components`, keep explicit aliases in `components.json`. The CLI uses those aliases to route files across workspace boundaries.
:::

## Using `package.json#imports`

For a monorepo that uses package imports and does not rely on `tsconfig.json` `paths`, use:

- local `#...` aliases for files inside each workspace
- workspace package `exports` for shared imports such as `@workspace/ui/components`

For example, an app workspace can use local package imports:

```json showLineNumbers title="apps/web/package.json"
{
  "name": "web",
  "private": true,
  "imports": {
    "#components/*": "./src/app/components/*.ts",
    "#lib/*": "./src/app/lib/*.ts",
    "#hooks/*": "./src/app/hooks/*.ts"
  },
  "dependencies": {
    "@workspace/ui": "workspace:*"
  }
}
```

```json showLineNumbers title="apps/web/components.json"
{
  "aliases": {
    "components": "#components",
    "ui": "@workspace/ui/components/ui",
    "lib": "@workspace/ui/lib",
    "hooks": "#hooks",
    "utils": "@workspace/ui/lib/utils"
  }
}
```

And the shared UI package can expose its install targets with `exports`:

```json showLineNumbers title="packages/ui/package.json"
{
  "name": "@workspace/ui",
  "private": true,
  "imports": {
    "#components/*": "./src/components/*.ts",
    "#lib/*": "./src/lib/*.ts",
    "#hooks/*": "./src/hooks/*.ts"
  },
  "exports": {
    "./styles.css": "./src/styles.css",
    "./components/*": "./src/components/*.ts",
    "./lib/*": "./src/lib/*.ts",
    "./hooks/*": "./src/hooks/*.ts"
  }
}
```

```json showLineNumbers title="packages/ui/components.json"
{
  "aliases": {
    "components": "#components",
    "ui": "#components/ui",
    "lib": "#lib",
    "hooks": "#hooks",
    "utils": "#lib/utils"
  }
}
```

In this setup:

- files added from the app to the shared UI package are routed through `@workspace/ui/...`, so the button imports `@workspace/ui/lib/utils`
- files added inside `packages/ui` use the package-local `#...` aliases, so the same button imports `#lib/utils`
- the shared package must export any path referenced by another workspace

For more on package imports, see the [package imports guide](/docs/package-imports).
