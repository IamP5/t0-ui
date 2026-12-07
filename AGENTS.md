# t0-ui

An Angular design system in the shadcn style, built on ui-sdk (`@ui-sdk/angular`) and served as a shadcn-format registry.

| Command | What it does |
| --- | --- |
| `pnpm build` | Build the docs app |
| `pnpm test` | Run every test: `test:packages`, `test:registry`, `test:docs` |
| `pnpm tokens` | Regenerate `projects/registry/src/styles/*.css` |
| `pnpm registry:build` | Build the registry |
| `pnpm registry:dry <name>` | Build one registry item in memory and write nothing |
| `pnpm typecheck` | Type-check without emitting. Never run `tsc -b` |
| `pnpm gen` | Write the generated files a build needs. `start`, `build`, `test:docs` and `typecheck` run it first |
| `pnpm verify <name>` | Run every rule of one registry component. Add `--prove` to check that each rule kind catches a break |
| `pnpm verify --paths <globs>` | Run the class-token rule and the specs under those paths, for code outside `src/ui` |
| `pnpm verify` | Verify everything. A shadcn name with no folder yet does not fail it. Add `--expect-all` to exit 1 until every name of the shadcn map is ported |
| `pnpm parity <route>` | Compare a docs route with its ui.shadcn.com baseline. `pnpm parity:baseline` captures the baseline |

The verify-component skill explains the rule kinds and how to write one.

## ui-sdk

Before you use ui-sdk, follow the ui-sdk skill in `.agents/skills/ui-sdk/SKILL.md`, and read `node_modules/@ui-sdk/angular/docs/llms.txt`. To build a new component, also search `node_modules/@ui-sdk/angular/docs/core.md` by heading, and read `rendering.md` next to it.

- The skill names React, Vue, Svelte, Solid and web components. The Angular forms of its examples are in `rendering.md` and in the `.d.ts` files of `node_modules/@ui-sdk/angular/dist`.
- Where the skill says to run `tsc -b`, run `pnpm typecheck`.
- `pnpm verify <name>` enforces the skill's `references/agent-ready.md` as rule K5.

## Generators

`pnpm gen` runs every `scripts/gen-<name>.ts` in name order and passes its own arguments on. A new generator needs no edit to `package.json`. A generator writes only files that git ignores and reads nothing outside the repo. One that cannot keep to that is run by hand and is listed in `MANUAL` in `scripts/gen.ts`. Two of them read a clone of shadcn-ui/ui and write a file that is checked in: `scripts/gen-shadcn-map.ts` writes `projects/registry/shadcn-map.json`, and `scripts/gen-shadcn-classes.ts` writes `projects/registry/shadcn-classes.json`, the class tokens that K6 compares each part with. `scripts/gen-icon-map.ts` is the third.

## Worktrees

A new worktree needs one command before `pnpm verify <name>` works:

```bash
pnpm install --frozen-lockfile --offline
```

It took 1.7 to 2.0 seconds in three runs on the maintainer's Mac with a warm pnpm store. The `--offline` flag fails when the store lacks a package, so drop it on a machine that has never installed this repo. `pnpm parity` also needs Chromium, which `pnpm exec playwright install chromium` downloads once per machine into Playwright's cache, outside the repo.

## Dependencies and aliases

Only the orchestrator of a port edits `package.json`, `pnpm-lock.yaml`, `tsconfig.json`, `angular.json` and `.gitignore`.

| Alias | Folder |
| --- | --- |
| `@/components/ui/*` | `projects/registry/src/ui/*` |
| `@/components/example` | `projects/registry/src/components/example.ts` |
| `@/blocks/*` | `projects/registry/src/blocks/*` |
| `@/examples/*` | `projects/registry/src/examples/*` |
| `@/lib/*` | `projects/registry/src/lib/*` |

Import a chart part from its own path, such as `@unovis/ts/components/line`, and load `shiki` and chart code lazily. The root `@unovis/ts` entry pulls in map and graph code, and the docs build fails when the initial bundle passes 1 MB.
