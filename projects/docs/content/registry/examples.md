---
title: Examples
description: "Examples of registry items: styles, components, css vars, etc."
---

Each example on this page is a t0 item as `pnpm registry:build` writes it to `registry.json`, cut where it is long. Where t0 has no item of a kind, the section says so.

## registry:style

### Custom style that extends shadcn/ui

A `registry:style` item extends shadcn/ui's defaults when `npx shadcn init` sets up a project. `init` sets up shadcn's React templates and not an Angular app, so t0 has no `registry:style` item. The [`init` item](#custom-style-from-scratch) sets up an app instead.

### Custom style from scratch

A style with `extends: none` starts from nothing instead of shadcn/ui's defaults. t0's `init` item does the same job as a universal `registry:item`: every file has a `~/` target, so it installs before `components.json` exists, and it writes that file itself.

On `npx shadcn add`, the following will:

- Install `@ui-sdk/core`, `clsx`, `tailwind-merge` and the theme's font, `@fontsource-variable/inter`, as dependencies.
- Write `components.json`, with the `@t0` registry under `registries`.
- Write `src/styles.css` with the default theme, the import of its font, and the motion and typeset stylesheets.
- Write the `cn` helper to `src/app/lib/utils.ts`.

```json title="init.json" showLineNumbers
{
  "name": "init",
  "type": "registry:item",
  "title": "Init",
  "description": "Sets up a new Angular app: components.json, src/styles.css with the default theme and its fonts, motion and typeset, and the cn helper.",
  "dependencies": [
    "@fontsource-variable/inter",
    "@ui-sdk/core@0.1.0-beta.25",
    "clsx@^2.1.1",
    "tailwind-merge@^3.7.3"
  ],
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
      "path": "projects/registry/src/styles/motion.css",
      "type": "registry:file",
      "target": "~/src/styles/motion.css"
    },
    {
      "path": "projects/registry/src/styles/typeset.css",
      "type": "registry:file",
      "target": "~/src/styles/typeset.css"
    },
    {
      "path": "projects/registry/src/lib/utils.ts",
      "type": "registry:file",
      "target": "~/src/app/lib/utils.ts"
    }
  ]
}
```

## registry:theme

### Custom theme

Each t0 theme is a `registry:theme` item: `theme` for the default, one for each other base color, one for each accent and one for each motion level. Here is part of `theme-blue`:

```json title="theme-blue.json" showLineNumbers
{
  "name": "theme-blue",
  "type": "registry:theme",
  "title": "Blue theme",
  "description": "The default theme with blue as the primary color.",
  "cssVars": {
    "light": {
      "background": "oklch(1 0 0)",
      "foreground": "oklch(0.145 0 0)",
      "primary": "oklch(0.488 0.243 264.376)",
      "primary-foreground": "oklch(0.97 0.014 254.604)",
      "sidebar-primary": "oklch(0.546 0.245 262.881)",
      "sidebar-primary-foreground": "oklch(0.97 0.014 254.604)"
    },
    "dark": {
      "background": "oklch(0.145 0 0)",
      "foreground": "oklch(0.985 0 0)",
      "primary": "oklch(0.424 0.199 265.638)",
      "primary-foreground": "oklch(0.97 0.014 254.604)"
    }
  }
}
```

### Custom colors

No t0 item adds a color of its own. The themes set the tokens every component uses, such as `primary` and `sidebar-primary`, and [Create](/create) builds a theme with your choices.

## registry:block

### Custom block

A t0 block is a folder under `projects/registry/src/blocks`. Its item ships `index.ts`, every card, and every shared file they import. This is the start of `preview-02`, which ships 37 files:

```json title="preview-02.json" showLineNumbers
{
  "name": "preview-02",
  "type": "registry:block",
  "title": "Preview 02",
  "description": "A second wall of cards: finance, music and smart-home screens built from the components.",
  "files": [
    {
      "path": "projects/registry/src/blocks/preview-02/cards/account-access.ts",
      "type": "registry:block",
      "target": "@components/preview-02/cards/account-access.ts"
    },
    {
      "path": "projects/registry/src/blocks/preview-02/cards/album-card.ts",
      "type": "registry:block",
      "target": "@components/preview-02/cards/album-card.ts"
    }
  ]
}
```

### Install a block and override primitives

You can install an item and replace some of the files it brings with your own. The CLI resolves `registryDependencies` first and writes one file for each target, with the last one winning. No t0 item does this, but an item of your own can: this one installs t0's `card` and then writes its own `card.ts` over it.

```json title="custom-card.json" showLineNumbers
{
  "$schema": "https://ui.shadcn.com/schema/registry-item.json",
  "name": "custom-card",
  "type": "registry:ui",
  "registryDependencies": ["@t0/card"],
  "files": [
    {
      "path": "card.ts",
      "type": "registry:ui",
      "target": "@ui/card/card.ts",
      "content": "..."
    }
  ]
}
```

## registry:ui

### UI component

A `registry:ui` item is a reusable UI component. It can have dependencies, registry dependencies, and CSS variables.

```json title="button.json" showLineNumbers
{
  "name": "button",
  "type": "registry:ui",
  "title": "Button",
  "description": "A button with variants and sizes, and press feedback from the motion foundation.",
  "dependencies": [
    "@ui-sdk/angular@0.1.0-beta.25",
    "@ui-sdk/core@0.1.0-beta.25",
    "class-variance-authority@^0.7.1",
    "clsx@^2.1.1"
  ],
  "registryDependencies": ["<registry-url>/r/utils.json"],
  "files": [
    {
      "path": "projects/registry/src/ui/button/button.ts",
      "type": "registry:ui",
      "target": "@ui/button/button.ts"
    }
  ]
}
```

### UI component with CSS variables

No t0 component carries CSS variables. The `sidebar-*` colors that upstream's sidebar item adds are in every t0 theme instead, so the `sidebar` item lists only its code and the items it imports:

```json title="sidebar.json" showLineNumbers
{
  "name": "sidebar",
  "type": "registry:ui",
  "registryDependencies": [
    "<registry-url>/r/button.json",
    "<registry-url>/r/form-touch.json",
    "<registry-url>/r/input.json",
    "<registry-url>/r/sheet.json",
    "<registry-url>/r/skeleton.json",
    "<registry-url>/r/use-mobile.json",
    "<registry-url>/r/utils.json"
  ],
  "files": [
    {
      "path": "projects/registry/src/ui/sidebar/sidebar.ts",
      "type": "registry:ui",
      "target": "@ui/sidebar/sidebar.ts"
    }
  ]
}
```

## registry:lib

### Utility library

A `registry:lib` item is a utility library. Use it to share helper functions, constants, or other non-component code.

```json title="utils.json" showLineNumbers
{
  "name": "utils",
  "type": "registry:lib",
  "title": "Utils",
  "description": "The cn helper that merges Tailwind classes, and the override helper that a component merges its own classes with the class of its consumer by.",
  "dependencies": ["clsx@^2.1.1", "tailwind-merge@^3.7.3"],
  "files": [
    {
      "path": "projects/registry/src/lib/utils.ts",
      "type": "registry:lib",
      "target": "@lib/utils.ts"
    }
  ]
}
```

## registry:hook

### Custom hook

A `registry:hook` item is a custom hook. Angular has no hooks, so a t0 hook is a function that returns a signal. Its file installs under `@lib/`, next to the helpers.

```json title="use-mobile.json" showLineNumbers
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
```

### Hook with dependencies

`use-highlighted-code` depends on another item, the `highlighter` library:

```json title="use-highlighted-code.json" showLineNumbers
{
  "name": "use-highlighted-code",
  "type": "registry:hook",
  "registryDependencies": ["<registry-url>/r/highlighter.json"],
  "files": [
    {
      "path": "projects/registry/src/lib/use-highlighted-code.ts",
      "type": "registry:lib",
      "target": "@lib/use-highlighted-code.ts"
    }
  ]
}
```

## Target Placeholders

Use `files[].target` placeholders when a registry item should install files under the user's configured shadcn directories. The available placeholders are `@components/`, `@ui/`, `@lib/` and `@hooks/`.

The placeholders are resolved from `components.json`, so the same registry item works in projects using `@/`, custom TypeScript aliases, package imports or workspace package exports.

Anything after the placeholder is preserved. t0 uses that to keep a folder per component and per block: `@ui/button/button.ts` installs under the user's `ui` directory at `button/button.ts`, and a block keeps its `cards` folder.

```json title="preview-02.json" showLineNumbers
{
  "files": [
    {
      "path": "projects/registry/src/blocks/preview-02/cards/account-access.ts",
      "type": "registry:block",
      "target": "@components/preview-02/cards/account-access.ts"
    }
  ]
}
```

t0 uses `@ui/`, `@lib/` and `@components/`. It uses no `@hooks/` target, because its hooks install under `@lib/`.

The `target` controls where the file is written, even when it differs from the file `type`. The `example` item is a `registry:component` whose file installs under `@components/`, and each `registry:example` item does the same:

```json title="tooltip-example.json" showLineNumbers
{
  "files": [
    {
      "path": "projects/registry/src/examples/tooltip-example.ts",
      "type": "registry:example",
      "target": "@components/tooltip-example.ts"
    }
  ]
}
```

## registry:font

### Custom font

A `registry:font` item installs a Google Font. The `font` field is required and configures the font family, provider, import name, and CSS variable. t0 serves one for each font of the create page: `font-<name>` sets the font's own variable, and `font-heading-<name>` sets `--font-heading`.

```json title="font-inter.json" showLineNumbers
{
  "$schema": "https://ui.shadcn.com/schema/registry-item.json",
  "name": "font-inter",
  "type": "registry:font",
  "title": "Inter",
  "font": {
    "family": "'Inter Variable', sans-serif",
    "provider": "google",
    "variable": "--font-sans",
    "subsets": ["latin"],
    "import": "Inter",
    "dependency": "@fontsource-variable/inter"
  }
}
```

### Monospace font

```json title="font-jetbrains-mono.json" showLineNumbers
{
  "$schema": "https://ui.shadcn.com/schema/registry-item.json",
  "name": "font-jetbrains-mono",
  "type": "registry:font",
  "title": "JetBrains Mono",
  "font": {
    "family": "'JetBrains Mono Variable', monospace",
    "provider": "google",
    "variable": "--font-mono",
    "subsets": ["latin"],
    "import": "JetBrains_Mono",
    "dependency": "@fontsource-variable/jetbrains-mono"
  }
}
```

### Serif font

```json title="font-lora.json" showLineNumbers
{
  "$schema": "https://ui.shadcn.com/schema/registry-item.json",
  "name": "font-lora",
  "type": "registry:font",
  "title": "Lora",
  "font": {
    "family": "'Lora Variable', serif",
    "provider": "google",
    "variable": "--font-serif",
    "subsets": ["latin"],
    "import": "Lora",
    "dependency": "@fontsource-variable/lora"
  }
}
```

### Font with custom selector

Use the `selector` field to apply a font to specific CSS selectors instead of globally on `html`. This is useful for heading fonts or other targeted font applications. t0's `font-heading-<name>` items set no selector: the components that draw headings use `font-heading`.

```json title="font-playfair-display.json" showLineNumbers
{
  "$schema": "https://ui.shadcn.com/schema/registry-item.json",
  "name": "font-playfair-display",
  "type": "registry:font",
  "font": {
    "family": "'Playfair Display Variable', serif",
    "provider": "google",
    "import": "Playfair_Display",
    "variable": "--font-heading",
    "subsets": ["latin"],
    "selector": "h1, h2, h3, h4, h5, h6",
    "dependency": "@fontsource-variable/playfair-display"
  }
}
```

When `selector` is set, the font utility class (e.g. `font-heading`) is applied via CSS `@apply` on the specified selector within `@layer base`, instead of being added to the `<html>` element. The CSS variable is still injected on `<html>` so it's available globally.

## registry:base

### Custom base

A `registry:base` item is a complete design system base. It defines the full set of dependencies, CSS variables, and configuration for a project, with a `config` field that holds `components.json` settings such as `style`, `iconLibrary`, `tailwind.baseColor`, `aliases` and `registries`.

t0 has no `registry:base` item. Its `init` item writes `components.json` as a file instead, with the style, the aliases and the `@t0` registry. See [Custom style from scratch](#custom-style-from-scratch).

### Base from scratch

A base with `extends: none` does not extend shadcn/ui's defaults. t0 has no base items.

## Common Fields

### Author

Use the `author` field to add attribution to your registry items. No t0 item sets it.

### Dev dependencies

Use the `devDependencies` field to install packages as dev dependencies. No t0 item sets it.

### Metadata

Use the `meta` field to attach arbitrary metadata to your registry items. No t0 item sets it. The item's title and description come from its `.meta.json` file, which the build reads and does not ship.

## CSS Variables

### Custom Theme Variables

Add custom theme variables to the `theme` object. Every t0 theme adds its shadow and letter-spacing scales there:

```json title="theme.json" showLineNumbers
{
  "name": "theme",
  "type": "registry:theme",
  "cssVars": {
    "theme": {
      "shadow-sm": "0px 1px 3px 0px oklch(0 0 0 / 0.1), 0px 1px 2px -1px oklch(0 0 0 / 0.1)",
      "tracking-tight": "-0.025em"
    }
  }
}
```

### Override Tailwind CSS variables

The same object overrides Tailwind's own variables. t0's themes override the radius scale:

```json title="theme.json" showLineNumbers
{
  "name": "theme",
  "type": "registry:theme",
  "cssVars": {
    "theme": {
      "radius-sm": "calc(var(--radius) * 0.6)",
      "radius-lg": "var(--radius)"
    }
  }
}
```

## Add custom CSS

### Base styles

Every t0 theme adds base styles under `@layer base`:

```json title="theme.json" showLineNumbers
{
  "name": "theme",
  "type": "registry:theme",
  "css": {
    "@layer base": {
      "*": {
        "border-color": "var(--border)",
        "outline-color": "color-mix(in oklab, var(--ring) 50%, transparent)"
      },
      "body": {
        "background-color": "var(--background)",
        "color": "var(--foreground)",
        "letter-spacing": "var(--tracking-normal)"
      }
    }
  }
}
```

### Components

No t0 item adds rules under `@layer components`. Each component carries its classes in its own code.

## Add custom utilities

### Simple utility

t0 ships its utilities as a stylesheet, not as `@utility` keys under `css`. The `motion` item installs `src/styles/motion.css`, which holds simple utilities such as this one:

```css title="src/styles/motion.css" showLineNumbers
@utility motion-fade {
  --_motion-opacity: var(--motion-fade-from, 0);
}
```

### Complex utility

The same file holds larger ones, such as `motion-presence`, `motion-collapse` and `scroll-fade`, with nested rules and `@supports` blocks.

### Functional utilities

It also holds functional utilities, which take a value:

```css title="src/styles/motion.css" showLineNumbers
@utility scroll-fade-* {
  --_motion-scroll-fade-set: calc(var(--spacing) * --value(integer));
  --_motion-scroll-fade-set: --value([length], [percentage]);
}
```

## Add CSS imports

Use `@import` to add CSS imports to your registry item. The imports will be placed at the top of the CSS file.

### Basic import

The `motion` and `typeset` items each install a stylesheet and import it:

```json title="motion.json" showLineNumbers
{
  "name": "motion",
  "type": "registry:item",
  "files": [
    {
      "path": "projects/registry/src/styles/motion.css",
      "type": "registry:file",
      "target": "~/src/styles/motion.css"
    }
  ],
  "css": {
    "@import \"./styles/motion.css\"": {}
  }
}
```

The CLI skips an import that is already in the file only when its text matches exactly, so the `init` item writes the same `@import "./styles/motion.css"` line.

### Import with url() syntax

No t0 item uses a `url()` import.

### Import with media queries

No t0 item uses an import with a media query.

## Add custom plugins

Use `@plugin` to add Tailwind plugins to a registry item. When a plugin comes from an npm package, the package must also be in `dependencies`. No t0 item adds a plugin.

### Basic plugin usage

No t0 item uses one.

### Plugin with npm dependency

No t0 item uses one.

### Scoped and file-based plugins

No t0 item uses one.

### Multiple plugins with automatic ordering

No t0 item uses one.

## Combined imports and plugins

When an item has both `@import` and `@plugin` keys, the CLI places imports first, then plugins, then the rest. No t0 item has both. The `init` item writes its imports into `src/styles.css` as a file instead, with `@ui-sdk/core/layer.css` first, because it declares the layer order and must come before Tailwind.

## Add custom animations

An animation needs `@keyframes` under `css` and an `--animate-*` variable under `cssVars.theme`. No t0 item adds one that way. Its keyframes and animation utilities, such as `animate-caret-blink` and `shimmer`, are in `motion.css`.

## Add environment variables

You can add environment variables using the `envVars` field. Environment variables are added to the `.env.local` or `.env` file, and existing variables are not overwritten. No t0 item sets it.

:::callout
**IMPORTANT:** Use `envVars` to add development or example variables. Do NOT use it to add production variables.
:::

## Universal Items

As of `2.9.0`, you can create universal items that can be installed without framework detection or components.json.

To make an item universal i.e framework agnostic, all the files in the item must have an explicit target.

t0 has four: `init`, `skill`, `motion` and `typeset`. Here is the `skill` item, which installs a skill file for coding agents:

```json title="skill.json" showLineNumbers {8}
{
  "name": "skill",
  "type": "registry:item",
  "title": "Agent skill",
  "description": "A skill file that tells a coding agent how to build with t0-ui in this app.",
  "files": [
    {
      "path": "scripts/.generated/skill/SKILL.md",
      "type": "registry:file",
      "target": "~/.agents/skills/t0-ui/SKILL.md"
    }
  ],
  "docs": "The skill is at .agents/skills/t0-ui/SKILL.md. If your agent reads skills from another folder, such as .claude/skills, link or copy the t0-ui folder there."
}
```

It installs into a folder with no `components.json`:

```bash
npx shadcn@4.24.1 add <registry-url>/r/skill.json
```
