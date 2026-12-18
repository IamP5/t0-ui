---
title: shadcn
navTitle: CLI
description: Use the shadcn CLI to add components to your project.
---

## init

The `init` command initializes configuration and dependencies for shadcn's own templates. Its templates are React frameworks, so it does not set up an Angular app.

For t0-ui, add the `init` item instead. It writes `components.json`, `src/styles.css` with the default theme, the motion and typeset styles, and the `cn` helper.

```bash
npx shadcn@4.24.1 add <registry-url>/r/init.json --overwrite
```

**Options**

```bash
Usage: shadcn init|create [options] [components...]

initialize your project and install dependencies

Arguments:
  components                 names, url or local path to component

Options:
  -t, --template <template>  the template to use. (next, start, vite,
                             react-router, laravel, astro)
  -b, --base <base>          the component library to use. (base, radix, aria,
                             ui-sdk)
  --monorepo                 scaffold a monorepo project.
  --no-monorepo              skip the monorepo prompt.
  -p, --preset [name]        use a preset configuration
  -y, --yes                  skip confirmation prompt. (default: true)
  -d, --defaults             use default configuration: --template=next
                             --preset=base-nova (default: false)
  -f, --force                force overwrite of existing configuration.
                             (default: false)
  -c, --cwd <cwd>            the working directory. defaults to the current
                             directory.
  -n, --name <name>          the name for the new project.
  -s, --silent               mute output. (default: false)
  --css-variables            use css variables for theming. (default: true)
  --no-css-variables         do not use css variables for theming.
  --rtl                      enable RTL support.
  --no-rtl                   disable RTL support.
  --pointer                  enable pointer cursor for buttons.
  --no-pointer               disable pointer cursor for buttons.
  --reinstall                re-install existing UI components.
  --no-reinstall             do not re-install existing UI components.
  -h, --help                 display help for command
```

The `create` command is an alias for `init`.

The `init` item replaces `src/styles.css`, so move any styles you need to keep into another file first. See [Installation](/docs/installation/angular) for the full setup.

---

## add

Use the `add` command to add components and dependencies to your project.

```bash
npx shadcn@4.24.1 add @t0/button
```

The `@t0` namespace comes from the `registries` field that the `init` item writes to `components.json`. Without that field, the CLI finds `@t0` in shadcn's [registry directory](https://ui.shadcn.com/docs/directory), which lists the public registry at `https://t0-ui.dev`. Add `--dry-run` to list the files and dependencies an item would add without writing them.

**Options**

```bash
Usage: shadcn add [options] [components...]

add a component to your project

Arguments:
  components         item addresses to add

Options:
  -y, --yes          skip confirmation prompt. (default: false)
  -o, --overwrite    overwrite existing files. (default: false)
  -c, --cwd <cwd>    the working directory. defaults to the current directory.
  -a, --all          add all available components (default: false)
  -p, --path <path>  the path to add the component to.
  -s, --silent       mute output. (default: false)
  --dry-run          preview changes without writing files. (default: false)
  --diff [path]      show diff for a file.
  --view [path]      show file contents.
  -h, --help         display help for command
```

Every command on this page pins version 4.24.1, the version the registry is tested with, and each **Options** block is the help that version prints.

---

## apply

The `apply` command applies a shadcn preset code to an existing project. The [Create](/create) page shows shadcn's code of a preset that shadcn's format holds, such as `b27GcrRo` for shadcn's default. For a preset in the `t0` style, such as the default, `t0001000082`, or one that sets a shadow, a tracking or a motion level it shows a code that starts with `t`, which only t0-ui reads and the shadcn CLI rejects. t0-ui's themes are registry items, one for each base color, accent and motion level:

```bash
npx shadcn@4.24.1 add @t0/theme-blue
```

[Create](/create) also gives you one command that sets a new app up from a preset, with its style, icon library, theme and fonts. It is what `shadcn init --preset` does in a React app, and it reads both kinds of code:

```bash
npx shadcn@4.24.1 add "<registry-url>/r/init?preset=t0001000082" --overwrite
```

**Options**

```bash
Usage: shadcn apply [options] [preset]

apply a preset to an existing project

Arguments:
  preset             the preset to apply

Options:
  --preset <preset>  preset configuration to apply
  --only [parts]     apply only parts of a preset: theme, font
  -y, --yes          skip confirmation prompt. (default: false)
  -c, --cwd <cwd>    the working directory. defaults to the current directory.
  -s, --silent       mute output. (default: false)
  -h, --help         display help for command
```

---

## preset

The `preset` command inspects shadcn preset codes. It reads a code of the Create page that starts with `b`, which is shadcn's own, and rejects one that starts with `t`.

```bash
Usage: shadcn preset [options] [command]

manage presets

Commands:
  decode [options] <code>  decode a preset code
  resolve|info [options]   resolve a preset from your project
  url <code>               get the create URL for a preset code
  open <code>              open a preset code in the browser
```

### preset decode

Decodes a preset code.

### preset resolve

Resolves the preset from the current project. `preset info` is an alias.

### preset url

Prints the shadcn create URL for a preset code.

### preset open

Opens a preset code in the browser.

---

## view

Use the `view` command to view items from the registry before installing them.

```bash
npx shadcn@4.24.1 view @t0/button
```

You can view multiple items at once:

```bash
npx shadcn@4.24.1 view @t0/button @t0/card @t0/dialog
```

**Options**

```bash
Usage: shadcn view [options] <items...>

view items from the registry

Arguments:
  items            item addresses to view

Options:
  -c, --cwd <cwd>  the working directory. defaults to the current directory.
  -h, --help       display help for command
```

---

## search

Use the `search` command to search for items from registries.

```bash
npx shadcn@4.24.1 search @t0
```

You can search with a query:

```bash
npx shadcn@4.24.1 search @t0 -q "button"
```

The `list` command is an alias for `search`.

**Options**

```bash
Usage: shadcn search|list [options] [registries...]

search items from registries

Arguments:
  registries             the registry addresses to search. Supports namespaces,
                         GitHub sources and URLs. When omitted, searches all
                         registries configured in components.json.

Options:
  -c, --cwd <cwd>        the working directory. defaults to the current
                         directory.
  -q, --query <query>    query string
  -t, --type <type>      filter by item type, e.g. ui, block, hook.
                         Comma-separated for multiple.
  -l, --limit <number>   maximum number of items to display (default: "100")
  -o, --offset <number>  number of items to skip (default: "0")
  --json                 output as JSON. (default: false)
  -h, --help             display help for command
```

---

## build

Use the `build` command to generate the registry JSON files from a `registry.json` file.

```bash
npx shadcn@4.24.1 build
```

In this repo, `pnpm registry:build` generates `registry.json` from the source tree, validates it with `shadcn registry validate`, and runs `shadcn build` with `--output projects/docs/public/r`. Set `T0_REGISTRY_URL` to the site that will serve `/r/`. It defaults to `http://localhost:4200`.

```bash
T0_REGISTRY_URL=https://example.com pnpm registry:build
```

**Options**

```bash
Usage: shadcn build [options] [registry]

build components for a shadcn registry

Arguments:
  registry             path to registry.json file (default: "./registry.json")

Options:
  -o, --output <path>  destination directory for json files (default:
                       "./public/r")
  -c, --cwd <cwd>      the working directory. defaults to the current directory.
  -h, --help           display help for command
```

---

## docs

The `docs` command prints links to the documentation of shadcn's own components. For `button` it links the Radix UI page on ui.shadcn.com, not t0-ui's. For t0-ui, read these pages or the guide at `<registry-url>/llms.txt`.

**Options**

```bash
Usage: shadcn docs [options] <components...>

get docs, api references and usage examples for components

Arguments:
  components         component names

Options:
  -c, --cwd <cwd>    the working directory. defaults to the current directory.
  -b, --base <base>  the base to use: base, radix, aria, or ui-sdk. defaults to
                     project base.
  --json             output as JSON. (default: false)
  -h, --help         display help for command
```

---

## info

Use the `info` command to get information about your project: the framework it detects, the configuration and aliases in `components.json`, and the paths they resolve to.

```bash
npx shadcn@4.24.1 info
```

**Options**

```bash
Usage: shadcn info [options]

get information about your project

Options:
  -c, --cwd <cwd>  the working directory. defaults to the current directory.
  --json           output as JSON. (default: false)
  -h, --help       display help for command
```

---

## migrate

The `migrate` command runs migrations written for shadcn's React components. t0-ui has not been tested with them. If you run one, run it on a clean commit and review the diff.

```bash
npx shadcn@4.24.1 migrate --list
```

**Options**

```bash
Usage: shadcn migrate [options] [migration] [path]

run a migration.

Arguments:
  migration          the migration to run.
  path               optional path or glob pattern to migrate.

Options:
  -c, --cwd <cwd>    the working directory. defaults to the current directory.
  -l, --list         list all migrations. (default: false)
  -y, --yes          skip confirmation prompt. (default: false)
  -f, --from <name>  the base color or icon library to migrate from.
  -t, --to <name>    the base color or icon library to migrate to.
  -h, --help         display help for command
```

### migrate cn

Migrates `clsx` and `tailwind-merge` to the `cn` package. t0-ui's `src/app/lib/utils.ts` builds its `override` helper on `tailwind-merge`, so keep that file as it is.

### migrate icons

Migrates your ui components to a different icon library. It rewrites React files only. For t0-ui's components, change [`iconLibrary`](/docs/components-json#iconlibrary) and add each component again.

### migrate base-color

Migrates your theme to a different base color. In t0-ui, add the theme item of the base color instead, such as `@t0/theme-zinc`.

### migrate rtl

Migrates your components to support RTL (right-to-left). See [RTL](/docs/rtl) for how t0-ui handles direction.

### migrate radix

Migrates `@radix-ui/react-*` imports to `radix-ui`. t0-ui does not use Radix UI.

---

## eject

The `eject` command inlines `shadcn/tailwind.css` and removes the `shadcn` dependency. The `init` item installs neither, so there is nothing to eject.

**Options**

```bash
Usage: shadcn eject [options]

inline shadcn/tailwind.css and remove the shadcn dependency

Options:
  -c, --cwd <cwd>  the working directory. defaults to the current directory.
  -y, --yes        skip confirmation prompt. (default: false)
  -s, --silent     mute output. (default: false)
  -h, --help       display help for command
```
