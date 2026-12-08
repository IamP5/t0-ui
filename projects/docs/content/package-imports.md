---
title: Package Imports
description: Configure t0-ui with package.json imports.
---

The `shadcn` CLI supports [package imports](https://nodejs.org/api/packages.html#imports) for installing components, rewriting imports, and resolving third-party registries.

Package imports let you use private `#...` import aliases from your `package.json` instead of `compilerOptions.paths` in `tsconfig.json`.

:::callout
The setups on this page are checked with `npx shadcn@4.24.1 add --dry-run`, which shows where each file goes and how its imports are rewritten. Building an Angular app with them is not tested yet.
:::

## Example

You configure `imports` in your `package.json`:

```json title="package.json" showLineNumbers
{
  "imports": {
    "#components/*": "./src/app/components/*.ts",
    "#lib/*": "./src/app/lib/*.ts",
    "#hooks/*": "./src/app/hooks/*.ts"
  }
}
```

Then import installed components using `#...` specifiers:

```ts
import { Button } from '#components/ui/button/button';
import { cn } from '#lib/utils';
```

:::callout
Package import specifiers must start with `#`. Use TypeScript 5 or later with `moduleResolution: "bundler"` and `resolvePackageJsonImports: true`.
:::

## App

For an Angular app that installs components into its own workspace.

:::steps

::step Configure `package.json`

Add imports for the t0-ui install targets. The `init` item puts the helpers in `src/app/lib`, and components go under `src/app/components`.

```json title="package.json" showLineNumbers
{
  "imports": {
    "#components/*": "./src/app/components/*.ts",
    "#lib/*": "./src/app/lib/*.ts",
    "#hooks/*": "./src/app/hooks/*.ts"
  }
}
```

::step Configure TypeScript

Enable package import resolution.

```json title="tsconfig.json" showLineNumbers
{
  "compilerOptions": {
    "moduleResolution": "bundler",
    "resolvePackageJsonImports": true
  }
}
```

You do not need `compilerOptions.paths` for these aliases.

::step Configure `components.json`

Use the same `#...` roots in `components.json`. The `init` item writes `@/app/...` aliases, so replace them after you add it.

```json title="components.json" showLineNumbers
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

The `ui` alias uses `#components/ui`. It is still covered by the `#components/*` import in `package.json`.

The `utils` alias uses `#lib/utils`. It is covered by `#lib/*`, so you do not need a separate `#utils` import.

With this setup, `npx shadcn@4.24.1 add @t0/button` writes `src/app/components/ui/button/button.ts`, and the button imports its helpers from `#lib/utils`.

:::

## Monorepo

In a monorepo, use package imports for files inside each package and package exports for files shared across workspaces.

For an app workspace:

```json title="apps/web/package.json" showLineNumbers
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

```json title="apps/web/components.json" showLineNumbers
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

For the shared UI package:

```json title="packages/ui/package.json" showLineNumbers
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

```json title="packages/ui/components.json" showLineNumbers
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

When you run `add` from `apps/web`, the component and its helpers go to the shared UI package and are imported from `@workspace/ui`.

```ts
import { Button } from '@workspace/ui/components/ui/button/button';
```

See the [monorepo docs](/docs/monorepo) for the rest of the setup.

## File extensions

The target pattern in `package.json#imports` controls whether rewritten imports include file extensions.

```json title="package.json" showLineNumbers
{
  "imports": {
    "#lib/*": "./src/app/lib/*.ts"
  }
}
```

This generates imports without extensions:

```ts
import { override } from '#lib/utils';
```

If you use a target without the extension:

```json title="package.json" showLineNumbers
{
  "imports": {
    "#lib/*": "./src/app/lib/*"
  }
}
```

The rewritten import keeps the source extension:

```ts
import { override } from '#lib/utils.ts';
```

For most apps, use the extension in the target pattern.

## Troubleshooting

If TypeScript cannot resolve a `#...` import, check that:

- the specifier starts with `#`
- the `imports` entry is in the nearest `package.json`
- `moduleResolution` is set to `bundler`
- `resolvePackageJsonImports` is enabled
- the matching target exists after components are added

If a component is installed but imports still point to `@/...`, check that `components.json` uses the same `#...` aliases as your package imports.
