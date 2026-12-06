# t0-ui

An Angular design system in the shadcn style, built on ui-sdk (`@ui-sdk/angular`) and served as a shadcn-format registry.

| Command | What it does |
| --- | --- |
| `pnpm build` | Build the docs app |
| `pnpm test` | Run every test: `test:packages`, `test:registry`, `test:docs` |
| `pnpm tokens` | Regenerate `projects/registry/src/styles/*.css` |
| `pnpm registry:build` | Build the registry |
| `pnpm typecheck` | Type-check without emitting. Never run `tsc -b` |
