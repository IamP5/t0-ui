---
title: registry-item.json
description: Specification for registry items.
---

The `registry-item.json` schema is used to define your custom registry items. `shadcn build` writes one such file for each t0 item to `/r/<name>.json`, with each file's source in `content`. Here is `highlighter`, with its content cut:

```json title="r/highlighter.json" showLineNumbers
{
  "$schema": "https://ui.shadcn.com/schema/registry-item.json",
  "name": "highlighter",
  "title": "Highlighter",
  "description": "Syntax highlighting on shiki core. The engine, each language and both themes load on first use.",
  "dependencies": ["shiki@^4.6.0"],
  "registryDependencies": ["http://localhost:4200/r/utils.json"],
  "files": [
    {
      "path": "projects/registry/src/lib/highlighter.ts",
      "content": "...",
      "type": "registry:lib",
      "target": "@lib/highlighter.ts"
    }
  ],
  "type": "registry:lib"
}
```

<p><a href="/docs/registry/examples">See more examples</a></p>

## Definitions

You can see the JSON Schema for `registry-item.json` [here](https://ui.shadcn.com/schema/registry-item.json).

### $schema

The `$schema` property is used to specify the schema for the `registry-item.json` file. `shadcn build` adds it to every item file it writes.

```json title="registry-item.json" showLineNumbers
{
  "$schema": "https://ui.shadcn.com/schema/registry-item.json"
}
```

### name

The name of the item. This is used to identify the item in the registry. It should be unique for your registry. t0 names each component after shadcn's item for the same component.

```json title="registry-item.json" showLineNumbers
{
  "name": "button"
}
```

### title

A human-readable title for your registry item. Keep it short and descriptive. t0 reads it from the item's `.meta.json` file.

```json title="registry-item.json" showLineNumbers
{
  "title": "Button"
}
```

### description

A description of your registry item. This can be longer and more detailed than the `title`. t0 reads it from the `.meta.json` file too.

```json title="registry-item.json" showLineNumbers
{
  "description": "A button with variants and sizes, and press feedback from the motion foundation."
}
```

### type

The `type` property is used to specify the type of your registry item. This is used to determine the type and target path of the item when resolved for a project.

```json title="registry-item.json" showLineNumbers
{
  "type": "registry:ui"
}
```

The following types are supported. The last column says which t0 items use each one.

| Type                 | Description                                       | t0 items                                  |
| -------------------- | ------------------------------------------------- | ----------------------------------------- |
| `registry:base`      | Use for entire design systems.                    | None                                      |
| `registry:block`     | Use for complex components with multiple files.   | `preview`, `preview-02`                   |
| `registry:component` | Use for simple components.                        | `example`                                 |
| `registry:font`      | Use for fonts.                                    | None                                      |
| `registry:lib`       | Use for lib and utils.                            | `utils`, `popup`, `form-touch`, `highlighter` |
| `registry:hook`      | Use for hooks.                                    | `use-mobile`, `use-highlighted-code`      |
| `registry:ui`        | Use for UI components and single-file primitives. | Every component                           |
| `registry:page`      | Use for page or file-based routes.                | None                                      |
| `registry:file`      | Use for miscellaneous files.                      | Files of `init`, `skill`, `motion`, `typeset` |
| `registry:style`     | Use for registry styles. eg. `new-york`.          | None                                      |
| `registry:theme`     | Use for themes.                                   | `theme` and every `theme-*` item          |
| `registry:item`      | Use for universal registry items.                 | `init`, `skill`, `motion`, `typeset`      |

t0 also uses `registry:example` for the example pages, `button-example` and the others. The CLI accepts that type, though upstream's table leaves it out.

### author

The `author` property is used to specify the author of the registry item. No t0 item sets it.

```json title="registry-item.json" showLineNumbers
{
  "author": "John Doe <john@doe.com>"
}
```

### dependencies

The `dependencies` property is used to specify the dependencies of your registry item. This is for `npm` packages.

Use `@version` to specify the version of the package. t0 pins every dependency to the version or range in the root `package.json`.

```json title="registry-item.json" showLineNumbers
{
  "dependencies": [
    "@ui-sdk/angular@0.1.0-beta.24",
    "@ui-sdk/core@0.1.0-beta.24",
    "class-variance-authority@^0.7.1",
    "clsx@^2.1.1"
  ]
}
```

### devDependencies

The `devDependencies` property is used to specify the dev dependencies of your registry item. These are `npm` packages that are only needed during development. No t0 item sets it.

```json title="registry-item.json" showLineNumbers
{
  "devDependencies": ["name@1.2.0"]
}
```

### registryDependencies

Used for registry dependencies. Each entry is an item address.

- For `shadcn/ui` registry items such as `button`, `input`, `select`, etc use the name eg. `['button', 'input', 'select']`. A bare name always means shadcn's own React item, so a t0 item never uses one.
- For namespaced registry items, use `@namespace/item-name` eg. `['@t0/utils']`.
- For GitHub registry items, use `owner/repo/item-name` eg. `['acme/ui/button']`.
- For custom registry items use the URL of the registry item eg. `['https://example.com/r/hello-world.json']`.
- For local registry item files use a file path eg. `['./hello-world.json']`.

t0 writes the URL of each item. That way an item installs by URL even in a project that has no `@t0` namespace yet:

```json title="registry-item.json" showLineNumbers
{
  "registryDependencies": [
    "http://localhost:4200/r/button.json",
    "http://localhost:4200/r/example.json",
    "http://localhost:4200/r/tooltip.json"
  ]
}
```

See the [Getting Started](/docs/registry/getting-started#add-the-item-to-the-registry) page for how the build finds them in the imports.

### files

The `files` property is used to specify the files of your registry item. Each file has a `path`, `type` and `target` (optional) property.

**The `target` property is required for `registry:page` and `registry:file` types.**

```json title="registry-item.json" showLineNumbers
{
  "files": [
    {
      "path": "scripts/.generated/init/components.json",
      "type": "registry:file",
      "target": "~/components.json"
    },
    {
      "path": "scripts/.generated/init/styles.css",
      "type": "registry:file",
      "target": "~/src/styles.css"
    },
    {
      "path": "projects/registry/src/lib/utils.ts",
      "type": "registry:file",
      "target": "~/src/app/lib/utils.ts"
    }
  ]
}
```

#### path

The `path` property is used to specify the path to the file in your registry. This path is used by the build script to parse, transform and build the registry JSON payload. t0's paths are relative to the root of the repo.

#### type

The `type` property is used to specify the type of the file. See the [type](#type) section for more information.

#### target

The `target` property is used to indicate where the file should be placed in a project. This is optional and only required for `registry:page` and `registry:file` types.

By default, the `shadcn` cli will read a project's `components.json` file to determine the target path. For some files, such as routes or config you can specify the target path manually.

Use `~` to refer to the root of the project e.g `~/components.json`.

You can also use registry target placeholders to place files under the directories configured by the user's `components.json`. These placeholders are only supported at the start of `target` and are independent of the project's import prefix.

| Placeholder    | Resolves to          |
| -------------- | -------------------- |
| `@components/` | `aliases.components` |
| `@ui/`         | `aliases.ui`         |
| `@lib/`        | `aliases.lib`        |
| `@hooks/`      | `aliases.hooks`      |

Every t0 component, helper, example and block file uses one. Anything after the placeholder is preserved, so each component keeps its own folder. With the aliases the `init` item writes, `@ui/button/button.ts` installs at `src/app/components/ui/button/button.ts`.

```json title="registry-item.json" showLineNumbers
{
  "files": [
    {
      "path": "projects/registry/src/ui/button/button.ts",
      "type": "registry:ui",
      "target": "@ui/button/button.ts"
    },
    {
      "path": "projects/registry/src/components/example.ts",
      "type": "registry:component",
      "target": "@components/example.ts"
    },
    {
      "path": "projects/registry/src/lib/utils.ts",
      "type": "registry:lib",
      "target": "@lib/utils.ts"
    }
  ]
}
```

The `target` property decides where the file is written. It can point to a different shadcn directory than the file `type`. t0's hooks are an instance: the item is a `registry:hook`, and its file installs under `@lib/`, where the components that use it import it from.

```json title="registry-item.json" showLineNumbers
{
  "files": [
    {
      "path": "projects/registry/src/lib/use-mobile.ts",
      "type": "registry:lib",
      "target": "@lib/use-mobile.ts"
    }
  ]
}
```

Unknown placeholders are treated as regular target paths. For example, `@foo/bar.ts` is written as `foo/bar.ts`. Embedded placeholders such as `components/@ui/button.ts` are also treated as regular paths.

:::callout
`@utils/` is not supported because `utils` points to a file, not a directory.
:::

### tailwind

**DEPRECATED:** Use `cssVars.theme` instead for Tailwind v4 projects.

The `tailwind` property is used for Tailwind v3 configuration such as `theme`, `plugins` and `content`. t0 is built on Tailwind CSS 4, and no t0 item sets it.

### cssVars

Use to define CSS variables for your registry item. Every t0 theme sets them. The CLI writes `light` to `:root`, `dark` to `.dark`, and `theme` into `@theme inline`. Here is part of `theme-blue`:

```json title="registry-item.json" showLineNumbers
{
  "cssVars": {
    "theme": {
      "font-sans": "'Geist Variable', ui-sans-serif, system-ui, sans-serif",
      "radius-sm": "calc(var(--radius) * 0.6)"
    },
    "light": {
      "primary": "oklch(0.488 0.243 264.376)",
      "primary-foreground": "oklch(0.97 0.014 254.604)"
    },
    "dark": {
      "primary": "oklch(0.424 0.199 265.638)",
      "primary-foreground": "oklch(0.97 0.014 254.604)"
    }
  }
}
```

### css

Use `css` to add new rules to the project's CSS file eg. `@layer base`, `@layer components`, `@utility`, `@keyframes`, `@plugin`, etc. Each t0 theme carries its base layer and its motion level this way:

```json title="registry-item.json" showLineNumbers
{
  "css": {
    ":root": {
      "color-scheme": "light"
    },
    ".dark": {
      "color-scheme": "dark"
    },
    "@layer base": {
      "body": {
        "background-color": "var(--background)",
        "color": "var(--foreground)",
        "letter-spacing": "var(--tracking-normal)"
      }
    },
    ":root:not([data-motion])": {
      "--motion-speed": "1",
      "--motion-intensity": "1"
    }
  }
}
```

The `motion` and `typeset` items use it to add one import each:

```json title="registry-item.json" showLineNumbers
{
  "css": {
    "@import \"./styles/motion.css\"": {}
  }
}
```

### envVars

Use `envVars` to add environment variables to your registry item. Environment variables are added to the `.env.local` or `.env` file. Existing variables are not overwritten. No t0 item sets it.

```json title="registry-item.json" showLineNumbers
{
  "envVars": {
    "API_URL": "http://localhost:4000"
  }
}
```

:::callout
**IMPORTANT:** Use `envVars` to add development or example variables. Do NOT use it to add production variables.
:::

### font

The `font` property is required for `registry:font` items. It configures the font family, provider, import name, CSS variable, and the npm package to install for non-Next.js projects. t0 has no `registry:font` item: its themes name the Geist fonts in `cssVars.theme`, and the app loads them.

| Property     | Type       | Required | Description                                                                               |
| ------------ | ---------- | -------- | ----------------------------------------------------------------------------------------- |
| `family`     | `string`   | Yes      | The CSS font-family value.                                                                |
| `provider`   | `string`   | Yes      | The font provider. Currently only `google` is supported.                                  |
| `import`     | `string`   | Yes      | The import name for the font from `next/font/google`.                                     |
| `variable`   | `string`   | Yes      | The CSS variable name for the font (e.g., `--font-sans`, `--font-mono`).                  |
| `weight`     | `string[]` | No       | Array of font weights to include.                                                         |
| `subsets`    | `string[]` | No       | Array of font subsets to include.                                                         |
| `selector`   | `string`   | No       | CSS selector to apply the font to. Defaults to `html`.                                    |
| `dependency` | `string`   | No       | The npm package to install for non-Next.js projects (e.g., `@fontsource-variable/inter`). |

### docs

Use `docs` to show custom documentation or message when installing your registry item via the CLI. The `init`, `skill`, `motion` and `typeset` items use it.

```json title="registry-item.json" showLineNumbers
{
  "docs": "The skill is at .agents/skills/t0-ui/SKILL.md. If your agent reads skills from another folder, such as .claude/skills, link or copy the t0-ui folder there."
}
```

### categories

Use `categories` to organize your registry item. No t0 item sets it.

```json title="registry-item.json" showLineNumbers
{
  "categories": ["sidebar", "dashboard"]
}
```

### meta

Use `meta` to add additional metadata to your registry item. You can add any key/value pair that you want to be available to the registry item. No t0 item sets it.

```json title="registry-item.json" showLineNumbers
{
  "meta": { "foo": "bar" }
}
```
