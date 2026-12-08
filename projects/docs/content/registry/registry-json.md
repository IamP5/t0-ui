---
title: registry.json
description: Schema for running your own component registry.
---

The `registry.json` schema is used to define your custom component registry. In this repo, `pnpm registry:build` writes the file from the source tree. Here it is, cut to one item:

```json title="registry.json" showLineNumbers
{
  "$schema": "https://ui.shadcn.com/schema/registry.json",
  "name": "t0",
  "homepage": "http://localhost:4200",
  "items": [
    {
      "name": "tooltip-example",
      "type": "registry:example",
      "title": "Tooltip",
      "description": "Tooltips on each side, with shortcuts, on links, on disabled buttons and with long text.",
      "dependencies": [
        "@lucide/angular@^1.88.0",
        "@ui-sdk/angular@0.1.0-beta.24",
        "@ui-sdk/core@0.1.0-beta.24"
      ],
      "registryDependencies": [
        "http://localhost:4200/r/button.json",
        "http://localhost:4200/r/example.json",
        "http://localhost:4200/r/tooltip.json"
      ],
      "files": [
        {
          "path": "projects/registry/src/examples/tooltip-example.ts",
          "type": "registry:example",
          "target": "@components/tooltip-example.ts"
        }
      ]
    }
  ]
}
```

A hand-written registry can also be organized across several `registry.json` files using `include`. t0's is generated as one file and does not use it.

The shadcn CLI can also read a `registry.json` at the root of a public GitHub repository. t0's file is generated at build time and not committed, so t0 is not installed from GitHub.

## Definitions

You can see the JSON Schema for `registry.json` [here](https://ui.shadcn.com/schema/registry.json). `pnpm registry:build` checks the file against it with `shadcn registry validate`.

### $schema

The `$schema` property is used to specify the schema for the `registry.json` file.

```json title="registry.json" showLineNumbers
{
  "$schema": "https://ui.shadcn.com/schema/registry.json"
}
```

### name

The `name` property is used to specify the name of your registry. This is used for data attributes and other metadata.

```json title="registry.json" showLineNumbers
{
  "name": "t0"
}
```

### homepage

The homepage of your registry. This is used for data attributes and other metadata. t0 sets it to `T0_REGISTRY_URL`, the site that serves `/r/`.

```json title="registry.json" showLineNumbers
{
  "homepage": "http://localhost:4200"
}
```

### include

The `include` property composes a hand-written registry from other `registry.json` files. Each path is relative to the file that lists it and must name a `registry.json` file, not a folder. Included files may omit `name` and `homepage`, and `shadcn build` flattens them, so the built `registry.json` has no `include`.

t0 does not use `include`. Its source is the folder tree under `projects/registry/src`, and the generator writes every item into the one `items` array. Item names must be unique across the registry, and the generator fails when two items share a name.

### items

The `items` in your registry. Each item must implement the [registry-item schema specification](https://ui.shadcn.com/schema/registry-item.json).

```json title="registry.json" showLineNumbers
{
  "items": [
    {
      "name": "use-mobile",
      "type": "registry:hook",
      "title": "Use mobile",
      "description": "A signal that says whether the viewport is narrower than 768px.",
      "dependencies": [],
      "files": [
        {
          "path": "projects/registry/src/lib/use-mobile.ts",
          "type": "registry:lib",
          "target": "@lib/use-mobile.ts"
        }
      ]
    }
  ]
}
```

The root `registry.json` must define at least one of `items` or `include`. If `items` is omitted, it defaults to an empty array.

See the [registry-item schema documentation](/docs/registry/registry-item-json) for more information.
