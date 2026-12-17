---
title: components.json
description: Configuration for your project.
---

The `components.json` file holds configuration for your project.

The shadcn CLI uses it to understand how your project is set up and where to put the components it adds, and to find the `@t0` registry.

:::callout title="Note: The `components.json` file is optional"
It is **only required if you're using the CLI** to add components to your project. If you're using the copy and paste method, you don't need this file.
:::

The `init` item writes a `components.json` file to the root of your project:

```bash
npx shadcn@4.24.1 add <registry-url>/r/init.json --overwrite
```

This is the file it writes:

```json title="components.json"
{
  "$schema": "https://ui.shadcn.com/schema.json",
  "style": "ui-sdk-t0",
  "rsc": false,
  "tsx": true,
  "tailwind": {
    "config": "",
    "css": "src/styles.css",
    "baseColor": "neutral",
    "cssVariables": true
  },
  "aliases": {
    "components": "@/app/components",
    "ui": "@/app/components/ui",
    "lib": "@/app/lib",
    "hooks": "@/app/hooks",
    "utils": "@/app/lib/utils"
  },
  "iconLibrary": "lucide",
  "menuColor": "default-translucent",
  "menuAccent": "subtle",
  "registries": {
    "@t0": "<registry-url>/r/styles/{style}/{name}.json"
  }
}
```

See the [CLI section](/docs/cli) for more information.

## $schema

You can see the JSON Schema for `components.json` [here](https://ui.shadcn.com/schema.json).

```json title="components.json"
{
  "$schema": "https://ui.shadcn.com/schema.json"
}
```

## style

The style for your components. The `init` item sets it to `ui-sdk-t0`, and the CLI installs each component in this style.

```json title="components.json"
{
  "style": "ui-sdk-t0"
}
```

There are nine styles: `t0`, which t0 designs itself, and shadcn's eight, `vega`, `nova`, `maia`, `lyra`, `mira`, `luma`, `rhea` and `sera`. A style changes the shapes and spacing of the components, not the colors or the font. To start in another style, add the `init` item of its folder, such as `<registry-url>/r/styles/ui-sdk-nova/init.json`.

## tailwind

Configuration to help the CLI understand how Tailwind CSS is set up in your project.

See the [installation section](/docs/installation) for how to set up Tailwind CSS.

### tailwind.config

Path to where your `tailwind.config.js` file is located. **For Tailwind CSS v4, leave this blank.** t0-ui needs Tailwind CSS 4, so the `init` item leaves it blank.

```json title="components.json"
{
  "tailwind": {
    "config": ""
  }
}
```

### tailwind.css

Path to the CSS file that imports Tailwind CSS into your project. In an Angular app it is the global stylesheet, `src/styles.css`.

```json title="components.json"
{
  "tailwind": {
    "css": "src/styles.css"
  }
}
```

### tailwind.baseColor

The base color of the theme tokens. The `init` item writes `neutral`, the base color of its default theme. To change the base color, add the theme item of another one:

```bash
npx shadcn@4.24.1 add @t0/theme-zinc
```

```json title="components.json"
{
  "tailwind": {
    "baseColor": "neutral"
  }
}
```

### tailwind.cssVariables

t0-ui's components use semantic theme tokens like `background`, `foreground`, and `primary`, which its themes define as CSS variables. Keep `tailwind.cssVariables` set to `true`.

```json title="components.json"
{
  "tailwind": {
    "cssVariables": true
  }
}
```

For more information, see the [theming docs](/docs/theming).

### tailwind.prefix

The prefix to use for your Tailwind CSS utility classes. The `init` item writes no prefix, and t0-ui has not been tested with one.

```json title="components.json"
{
  "tailwind": {
    "prefix": "tw-"
  }
}
```

## rsc

Whether or not to enable support for React Server Components. Angular has none, so the `init` item sets it to `false`.

```json title="components.json"
{
  "rsc": false
}
```

## tsx

Choose between TypeScript or JavaScript components. t0-ui's components are TypeScript files, so the `init` item sets it to `true`.

```json title="components.json"
{
  "tsx": true
}
```

## iconLibrary

The icon library of your components: `lucide`, `tabler`, `hugeicons`, `phosphor` or `remixicon`. The `init` item sets it to `lucide`, and t0-ui's components then draw their icons with `@lucide/angular`.

```json title="components.json"
{
  "iconLibrary": "lucide"
}
```

The shadcn CLI rewrites the icons of a React component for this library when it adds one. It does not rewrite an Angular component, so the registry serves every style in each library, in a folder of the style. To start with another library, add the `init` item of that folder, such as `<registry-url>/r/styles/ui-sdk-t0/phosphor/init.json`. It writes the library here and in the address of the `@t0` registry:

```json title="components.json"
{
  "iconLibrary": "phosphor",
  "registries": {
    "@t0": "<registry-url>/r/styles/{style}/phosphor/{name}.json"
  }
}
```

A component of such a folder imports each icon from the package of its library, `@tabler/icons`, `@hugeicons/core-free-icons`, `@phosphor-icons/core` or `remixicon`, and draws it with the `Icon` directive of `src/app/lib/icon.ts`, which the CLI adds with the component. To change the library of an app later, change both values, then add each component again with `--overwrite`.

## menuColor

The color of a menu: `default`, `inverted`, `default-translucent` or `inverted-translucent`. An inverted menu is drawn in the dark tokens on a light page, and a translucent one lets the page show through. The `init` item of `t0` sets it to `default-translucent`, and those of shadcn's eight styles to `default`.

```json title="components.json"
{
  "menuColor": "default-translucent"
}
```

The content of a dropdown menu, a context menu, a menubar, a select and a combobox carries two classes for it, `cn-menu-target` and `cn-menu-translucent`. The shadcn CLI rewrites them in a React component when it adds one. It does not rewrite an Angular component, so here the classes stay and the theme stylesheet says what they draw: the CSS that [Create](/create) gives for a preset with such a menu holds the rules.

## menuAccent

How a menu shows the row that has the focus: `subtle` or `bold`. A bold accent is the primary color of the theme. A translucent menu has the subtle accent only.

```json title="components.json"
{
  "menuAccent": "subtle"
}
```

The accent is two tokens of the theme, `--accent` and `--accent-foreground`, which the CSS of [Create](/create) holds.

## aliases

The CLI uses these values to place the components it adds in the correct location and rewrite their imports.

You can back these aliases with either:

1. `compilerOptions.paths` in your `tsconfig.json`
2. `package.json#imports` with TypeScript package import resolution enabled

The aliases in `components.json` are still required when using the CLI. They tell the CLI which import roots map to `components`, `ui`, `lib`, `hooks`, and `utils`.

:::callout
**Important:** If you're using package imports, enable `resolvePackageJsonImports` and use `moduleResolution: "bundler"` in your `tsconfig.json`. If you're using `paths`, make sure your aliases include the `src` directory.
:::

### Using `tsconfig` paths

This is the alias the `init` item's aliases expect. Add it to `compilerOptions` in `tsconfig.json`:

```json title="tsconfig.json"
{
  "compilerOptions": {
    "paths": {
      "@/*": ["./src/*"]
    }
  }
}
```

### Using `package.json#imports`

Recommended setup for a single-package app:

```json title="package.json"
{
  "imports": {
    "#components/*": "./src/app/components/*.ts",
    "#lib/*": "./src/app/lib/*.ts",
    "#hooks/*": "./src/app/hooks/*.ts"
  }
}
```

```json title="tsconfig.json"
{
  "compilerOptions": {
    "moduleResolution": "bundler",
    "resolvePackageJsonImports": true
  }
}
```

```json title="components.json"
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

The aliases in `components.json` still tell the CLI where to place `components`, `ui`, `lib`, `hooks`, and `utils`. `package.json#imports` provides the runtime and TypeScript resolution for those `#...` specifiers. With this setup, `npx shadcn@4.24.1 add @t0/button` writes `src/app/components/ui/button/button.ts` and rewrites its import of the `cn` helper file to `#lib/utils`.

For monorepos, see the [monorepo docs](/docs/monorepo). For more on package imports, see the [package imports guide](/docs/package-imports).

### aliases.utils

Import alias for your utility functions, where the `init` item puts the `cn` and `override` helpers.

```json title="components.json"
{
  "aliases": {
    "utils": "@/app/lib/utils"
  }
}
```

### aliases.components

Import alias for your components.

```json title="components.json"
{
  "aliases": {
    "components": "@/app/components"
  }
}
```

### aliases.ui

Import alias for `ui` components.

The CLI uses the `aliases.ui` value to determine where to place your `ui` components. Each component gets a folder of its own, such as `src/app/components/ui/button/button.ts`. Use this config if you want to customize the installation directory for your `ui` components.

```json title="components.json"
{
  "aliases": {
    "ui": "@/app/components/ui"
  }
}
```

### aliases.lib

Import alias for `lib` files.

```json title="components.json"
{
  "aliases": {
    "lib": "@/app/lib"
  }
}
```

### aliases.hooks

Import alias for `hooks`.

```json title="components.json"
{
  "aliases": {
    "hooks": "@/app/hooks"
  }
}
```

## registries

Configure the registries your project installs from. The `init` item adds the `@t0` registry, and you can add others, including private registries.

See the [Namespaced Registries](/docs/registry/namespace) documentation for detailed information.

### Basic Configuration

Configure registries with URL templates:

```json title="components.json"
{
  "registries": {
    "@t0": "<registry-url>/r/styles/{style}/{name}.json",
    "@acme": "https://registry.acme.com/{name}.json"
  }
}
```

The `{name}` placeholder is replaced with the resource name when installing.

### Advanced Configuration with Authentication

For private registries that require authentication, a registry can be an object with `url`, `headers` and `params`:

```json title="components.json"
{
  "registries": {
    "@private": {
      "url": "https://api.company.com/registry/{name}.json",
      "headers": {
        "Authorization": "Bearer ${REGISTRY_TOKEN}"
      },
      "params": {
        "version": "latest"
      }
    }
  }
}
```

Environment variables in the format `${VAR_NAME}` are expanded from your environment.

### Using Namespaced Registries

Once configured, install resources using the namespace syntax:

```bash
npx shadcn@4.24.1 add @t0/button
```

You can install from several registries in one command:

```bash
npx shadcn@4.24.1 add @t0/button @acme/header
```

### Example: Multiple Registry Setup

```json title="components.json"
{
  "registries": {
    "@t0": "<registry-url>/r/styles/{style}/{name}.json",
    "@company-ui": {
      "url": "https://registry.company.com/ui/{name}.json",
      "headers": {
        "Authorization": "Bearer ${COMPANY_TOKEN}"
      }
    }
  }
}
```

This configuration allows you to:

- Install t0-ui's components
- Access private company UI components with authentication

For more information about authentication, see the [Authentication](/docs/registry/authentication) documentation.
