---
title: FAQ
description: Frequently asked questions about running a registry.
---

## Frequently asked questions

### What does a complex component look like?

Here is t0's `preview-02` block, cut to three of its 37 files. It installs a page component, its cards, and `preview-context.ts`, a file that both preview blocks share, with five npm packages and 31 other items.

```json showLineNumbers
{
  "name": "preview-02",
  "type": "registry:block",
  "title": "Preview 02",
  "description": "A second wall of cards: finance, music and smart-home screens built from the components.",
  "dependencies": [
    "@lucide/angular@^1.88.0",
    "@ui-sdk/angular@0.1.0-beta.24",
    "@ui-sdk/core@0.1.0-beta.24",
    "@unovis/ts@1.8.1",
    "qrcode-generator@^2.0.4"
  ],
  "files": [
    {
      "path": "projects/registry/src/blocks/preview-02/cards/album-card.ts",
      "type": "registry:block",
      "target": "@components/preview-02/cards/album-card.ts"
    },
    {
      "path": "projects/registry/src/blocks/preview-02/index.ts",
      "type": "registry:block",
      "target": "@components/preview-02/index.ts"
    },
    {
      "path": "projects/registry/src/blocks/preview-context.ts",
      "type": "registry:block",
      "target": "@components/preview-context.ts"
    }
  ]
}
```

The build follows the imports of `index.ts` and each card to find the shared files. A block imports one as `@/blocks/preview-context`, and the CLI rewrites that import to where the file was installed.

### How do I add a new Tailwind color?

To add a new color you need to add it to `cssVars` under `light` and `dark` keys. No t0 item adds a color of its own, but an item of yours can:

```json showLineNumbers {5-10}
{
  "$schema": "https://ui.shadcn.com/schema/registry-item.json",
  "name": "brand",
  "type": "registry:theme",
  "cssVars": {
    "light": {
      "brand": "oklch(0.546 0.245 262.881)"
    },
    "dark": {
      "brand": "oklch(0.707 0.165 254.624)"
    }
  }
}
```

The CLI will update the project CSS file: it adds `--brand` to `:root` and `.dark`, and `--color-brand: var(--brand)` to `@theme inline`. Once updated, the new color is available as utility classes such as `bg-brand` and `text-brand`.

### Why does `button` in `registryDependencies` not resolve to t0's button?

A bare registry dependency name keeps the existing shadcn behavior: `button` means shadcn's own `button` item. In a t0 project, the CLI looks for it at `https://ui.shadcn.com/r/styles/t0/button.json`, which does not exist.

For t0's button, use its namespaced address or its URL.

```json title="registry-item.json" showLineNumbers
{
  "registryDependencies": ["@t0/button"]
}
```

t0's own items use the URL, so they resolve in a project with no `@t0` entry too.

### How do I pin a GitHub registry item?

A GitHub item address takes `#ref`, a branch, tag or commit SHA, such as `acme/ui/button#v1.2.0`. t0 is not installed from GitHub, and its registry serves one version of each item. To pin t0, build and serve the registry from the commit you want:

```bash
git checkout <tag-or-sha>
T0_REGISTRY_URL=<your-registry-url> pnpm registry:build
```

### Can GitHub registry addresses use private repositories?

Yes, for registries that live on GitHub: the CLI uses your GitHub credentials for private `github.com` repositories. t0 is not one of them. For a registry server that checks requests, use a [namespace](/docs/registry/namespace) with [authentication](/docs/registry/authentication).

### How do I add or override a Tailwind theme variable?

To add or override a theme variable you add it to `cssVars.theme` under the key you want to add or override. t0's themes override the radius scale this way:

```json showLineNumbers {5-10}
{
  "$schema": "https://ui.shadcn.com/schema/registry-item.json",
  "name": "theme",
  "type": "registry:theme",
  "cssVars": {
    "theme": {
      "radius-sm": "calc(var(--radius) * 0.6)",
      "radius-lg": "var(--radius)",
      "tracking-tight": "-0.025em"
    }
  }
}
```

The CLI writes each key into `@theme inline`, such as `--radius-sm: calc(var(--radius) * 0.6);`.
