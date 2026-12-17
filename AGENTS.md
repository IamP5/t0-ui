# t0-ui

An Angular design system in the shadcn style, built on ui-sdk (`@ui-sdk/angular`) and served as a shadcn-format registry.

| Command | What it does |
| --- | --- |
| `pnpm build` | Build the docs app |
| `pnpm test` | Run every test: `test:packages`, `test:registry`, `test:docs` |
| `pnpm tokens` | Regenerate `projects/registry/src/styles/*.css` |
| `pnpm registry:build` | Build the registry: one per style in `r/styles/ui-sdk-<style>/`, each style again per icon library in `r/styles/ui-sdk-<style>/<library>/`, and the default style, t0, in `r/` |
| `pnpm registry:dry <name>` | Build one registry item in memory, in every style and icon library, and write nothing |
| `pnpm registry:check` | Install the registry into a new Angular app as a user does, and build the app. It builds and serves the registry itself, or installs from a deployed one with `--url <address>`. It sets the app up from `r/init.json`, from the folder of a style with `--style <name>`, or from `r/init?preset=<code>` with `--preset <code>`, then changes the app to a second style and builds again. Needs the network |
| `pnpm typecheck` | Type-check without emitting. Never run `tsc -b` |
| `pnpm gen` | Write the generated files a build needs. `start`, `build`, `test:docs` and `typecheck` run it first |
| `pnpm verify <name>` | Run every rule of one registry component. The rules that read utilities, K1 and K2, run in each of the nine styles. Add `--prove` to check that each rule kind catches a break, in each style it runs in |
| `pnpm verify --paths <globs>` | Run the class-token rule and the specs under those paths, for code outside `src/ui` |
| `pnpm verify --changed` | Run before you hand work off: what the branch and the working tree reach, the browser tests CI leaves to you among it. `--base <ref>` compares with another commit than `origin/main` |
| `pnpm verify` | Verify everything, K1 and K2 in every style. A shadcn name with no folder yet does not fail it. Add `--expect-all` to exit 1 until every name of the shadcn map is ported |
| `pnpm parity <route>` | Compare a docs route with its ui.shadcn.com baseline. The docs app draws t0, so a route differs wherever t0 looks unlike shadcn, and a difference alone is no defect. `--all` runs every route, and `--no-build` serves `dist/docs/browser` as it is. The baseline is sealed: `pnpm parity:baseline --check` checks it, and `--add <route>` adds a route |

The verify-component skill explains the rule kinds and how to write one.

## ui-sdk

Before you use ui-sdk, follow the ui-sdk skill in `.agents/skills/ui-sdk/SKILL.md`, and read `node_modules/@ui-sdk/angular/docs/llms.txt`. To build a new component, also search `node_modules/@ui-sdk/angular/docs/core.md` by heading, and read `rendering.md` next to it.

- The skill names React, Vue, Svelte, Solid and web components. The Angular forms of its examples are in `rendering.md` and in the `.d.ts` files of `node_modules/@ui-sdk/angular/dist`.
- Where the skill says to run `tsc -b`, run `pnpm typecheck`.
- `pnpm verify <name>` enforces the skill's `references/agent-ready.md` as rule K5.

## Generators

`pnpm gen` runs every `scripts/gen-<name>.ts` in name order and passes its own arguments on. A new generator needs no edit to `package.json`. A generator writes only files that git ignores and reads nothing outside the repo. One that cannot keep to that is run by hand and is listed in `MANUAL` in `scripts/gen.ts`. Four of them read a clone of shadcn-ui/ui and write files that are checked in: `scripts/gen-shadcn-map.ts` writes `projects/registry/shadcn-map.json`, `scripts/gen-shadcn-classes.ts` writes `projects/registry/shadcn-classes.json`, the class tokens that K6 compares each part with, `scripts/gen-icon-map.ts` writes `projects/registry/icon-map.json`, the names of each icon in shadcn's five icon libraries, and `scripts/gen-styles.ts` writes the style files of the next section.

## Styles

A component under `projects/registry/src/ui/` names its look as shadcn's source does, with `cn-*` names, and writes its layout and behaviour as utilities. `projects/registry/src/styles/style-<name>.css` holds what each name draws in each style. There are nine: t0, which t0 designs itself, and shadcn's eight, vega, nova, maia, lyra, mira, luma, sera and rhea.

- `style-t0.css` is written by hand. No script changes it, no patch applies to it, and `style-report.json` has no entry for it. A name added by a fragment of `projects/registry/style-additions` needs its rule written there by hand, and `scripts/style-additions.test.ts` fails without one. `OWN_STYLES` of `scripts/styles.ts` names the styles of this kind, and `SHADCN_STYLES` the eight that the generators write. A style draws only: what a component does is in `src/ui`, and is one for every style.

- `scripts/gen-styles.ts --clone <path to apps/v4>` writes shadcn's eight files and `projects/registry/style-report.json` from shadcn's files, the house table of `verification/class-fidelity/house.ts` and `projects/registry/style-patches.json`. It is in `MANUAL`. To change what a name draws, add a patch with its reason and run it. Do not edit one of the eight by hand.
- A patch has a `kind`, which `scripts/style-patches.ts` describes. A structural patch says how a ui-sdk part differs from the part shadcn styles, and it is a rewrite that holds in every style: `variant` renames, takes off or drops a variant, `selector` rewrites text inside one, `utility` replaces every utility a pattern matches, and `tokens` replaces exact tokens that every style has. A `look` patch changes what the styles it names draw and applies to no other style. It is a contrast fix that K1 measured in each style it names, and its `why` holds the ratio. An entry of `to` in a `utility` patch may end in `$&`, which stands for the utility that matched, so a patch can write a utility again under another variant.
- The generator exits 1 when a patch that is for a style does not apply in it, and when a structural patch changes no style. For each style the report lists under `unchanged` the structural patches that found nothing to rewrite, under `lookNotApplied` the look patches of other styles, with `sameTokens` true where the style has the tokens the fix was measured on, and under `noRule` each name the style has no rule for, with the reason.
- `pnpm gen` runs `scripts/gen-style-trees.ts`, which writes one tree per style under `projects/registry/styles/ui-sdk-<style>/ui/`, with each name replaced by the style's tokens as `scripts/style-transform.ts` says. Git ignores the trees. The nova tree holds the specs and the `meta.json` files too. The others hold the component files only.
- The docs app draws t0, the default style, with the blocks and the examples in it: `projects/docs/tsconfig.app.json` points `@/components/ui/*` at the t0 tree. The registry tests, the docs specs and the specs of `pnpm verify` read the nova tree, which `tsconfig.json` names, so a spec expects nova's tokens while `pnpm start` and `pnpm build` draw t0's. K1, K2 and the conflict search of `scripts/class-override.ts` read the tree of each style in turn. K6, the conventions and the codemods read `src/ui`. `verification/ui-dir.ts` names the folders. The next section says what each rule covers in a style.
- `pnpm registry:build` reads `src/ui` and the style files, not the trees. It writes a full registry per style to `projects/docs/public/r/styles/ui-sdk-<style>/`, as shadcn serves `r/styles/<base>-<style>/`, and the one of the default style, t0, to `r/` as well (`DEFAULT_STYLE` of `scripts/registry-manifest.ts`). An item names a file by its path under `src/`, and ships the component in the style of its folder, formatted with Prettier. It names its dependencies inside its own folder. `components.json` of an app holds `"style": "ui-sdk-<style>"`, and its `@t0` namespace is `<url>/r/styles/{style}/{name}.json`. `scripts/registry-styles.test.ts` holds all of this, and that `r/` equals the t0 folder.
- Two names stay in every tree and in what a style ships, as classes: `cn-menu-target` and `cn-menu-translucent`, the hooks of the menu color, on the content of a dropdown menu, a context menu, a menubar, a select and a combobox (`KEPT` in `scripts/style-transform.ts`). shadcn's CLI rewrites them in JSX, which an Angular part has none of. The theme stylesheet says what they draw: `themeToCss` of `packages/theme/src/theme/compile.ts` gives an inverted menu the dark tokens under `.cn-menu-target` and writes the rule of `.cn-menu-translucent` for a translucent one, and nothing for the default. `scripts/menu-color.test.ts` holds that rule equal to the rule of every style file.
- `pnpm verify`, `pnpm test`, `pnpm build` and `pnpm typecheck` bring the trees in step first. `pnpm start` does so once, when it starts: after an edit under `src/ui`, run `pnpm gen` for the dev server to see it.
- `scripts/style-invariant.test.ts` fails when a part of the nova tree has other class tokens than the part had before the style files. A change of nova that is meant, such as a port of what shadcn changed, is recorded with `pnpm exec tsx scripts/style-invariant.ts --port "<folder> <part>" "<why>"`, which moves that one part of the fixture and keeps the reason under `ported`. `scripts/style-trees.test.ts` type-checks the nine trees. `scripts/gen-styles.test.ts` fails when a structural patch is not applied in a style, and when a style writes a state ui-sdk never sets or a literal timing that nova does not write under the same name.

## Verification in every style

A user installs one of nine styles, and t0 by default, so a rule that reads utilities runs on the tree of every style. The styles are listed in one order everywhere, t0 and then shadcn's in the order of its style picker: t0, vega, nova, maia, lyra, mira, luma, sera, rhea.

| Rule | In which styles | Why |
| --- | --- | --- |
| K1 text contrast | All nine, each against `verification/text-contrast/findings/<style>/` | A color is a utility of the style |
| K2 class tokens | All nine. The demos, the labs and `lib` are read once, with nova | A token is a utility of the style |
| Conflicts of `scripts/class-override.ts` | All nine, in `scripts/class-override.test.ts` | A conflict is between utilities |
| Merge order of `scripts/class-override.ts` | nova | It compares with shadcn's built class lists, and `shadcn-classes.json` holds the rules they are built from for nova alone. What it checks is the order in which the source merges, which is one for every style |
| K3, K4 and the other specs, the demo render, K5 | nova | A tree differs from the source only in a string that holds a `cn-*` name, which `scripts/style-trees.test.ts` pins, so behaviour is one for every style. The class tokens a spec expects are nova's |
| K6, the conventions, part coverage, the registry dry build | The source | They read how a component is written. The dry build builds every style |

- `check.ts --style <style>` of K1 and K2 and `scripts/class-override.ts --style <style>` run one style, and `--style all` runs every style and exits with the worst. `pnpm verify` and `pnpm verify <name>` pass `--style all`. No flag means nova.
- On the maintainer's Mac under load, K1 took 6 s for nova and 12 to 16 s for shadcn's eight, K2 took 2 s and 8 s, and the conflict search 3 s and 14 to 25 s. A style adds little because the palettes, the stylesheet and the models are loaded once. So there is no faster subset to choose.
- The models and the mutations of K1 and the mutations of `verification/class-tokens/allow/` are text of the nova tree. `--prove` applies them in nova. In every style it also breaks the style file: K1 draws a text color of a rule at 20% opacity and writes the files again in memory, and K2 breaks each token of the tree in turn.
- A pair below 4.5:1 that nova fixed with a look patch is fixed in every style that draws the same tokens: add the style to `styles` of the patch, or edit `style-t0.css`. A pair that fails in other styles alone gets its own look patch with the measured ratio in `why`. A style may record a finding only when nova records the same part, text color and surface, which is a defect the project keeps on purpose. `verification/text-contrast/styles.test.ts` fails otherwise. Record with `check.ts --record --style <style>`.

## Stored pictures of the docs app

A narrow screen shows a stored picture in place of a pictured block, an app of `/examples` and the cards of the home page. `pnpm exec tsx scripts/block-pictures.ts --url <a served build>` takes all of them again, in both color schemes. Run it after a change of how those parts look in t0.

## Icon libraries

A file under `projects/registry/src` draws Lucide, with `@lucide/angular`. shadcn's other four libraries, Tabler, Hugeicons, Phosphor and Remix Icon, are written from it. `projects/registry/src/agent/icons.md` says how to draw an icon and when to run the generator.

- `projects/registry/icon-map.json` holds under `uses` the name each Lucide class of a file has in the five libraries, read from the `IconPlaceholder` of shadcn's file. `scripts/gen-icon-map.ts <path to apps/v4> .` writes it and exits 1 on an icon shadcn's file gives no names for, and on a name the installed package of a library lacks. It is in `MANUAL`.
- `scripts/icon-transform.ts` writes a file in another library: each icon is one import from `@tabler/icons`, `@hugeicons/core-free-icons`, `@phosphor-icons/core` or `remixicon`, drawn with `Icon` of `projects/registry/src/lib/icon.ts`, which gives the `<svg>` what the React component of the library gives it. Those four packages are dev dependencies that only scripts read. No file the registry reads and no file of the docs app imports one, but `projects/docs/src/app/create/icons.ts`, which holds the Hugeicons of the builder's own chrome.
- `pnpm registry:build` writes each style in each of the four libraries to `r/styles/ui-sdk-<style>/<library>/`. The shadcn CLI rewrites the icons of a React file from `iconLibrary` of `components.json`, leaves an Angular file as it is, and fills only `{style}` and `{name}` in a registry address. So the `init` of such a folder writes `"iconLibrary": "<library>"` and the `@t0` namespace `<url>/r/styles/{style}/<library>/{name}.json`. An item there depends on the package of its library, at the installed version, and on the `icon` item. `scripts/registry-icons.test.ts` holds this, and compiles one style of each library with Angular's compiler, templates included.
- The theme has the axis `iconLibrary`, and a `b` code carries it as shadcn's does. The presets of maia and mira draw Hugeicons, and lyra's draws Phosphor.

## The preview of the create page

`/create` draws the chosen style as ui.shadcn.com does: the components as they are written, with their `cn-*` names, under the stylesheet of the style. `scripts/gen-create-preview.ts`, which `pnpm gen` runs, writes both into `projects/docs/src/app/create/generated`, which git ignores: a copy of `ui`, `blocks`, `examples` and `components` of `projects/registry/src`, and `styles/style-<name>.css`, each style file compiled into `@layer base`. `create/preview-style.ts` loads the stylesheet of the chosen style as text through `lazy()` and puts `style-<name>` on the preview, so none of it is in the initial script or in `content.css`.

- A file of the create page that draws inside the preview imports a component from `./generated/ui/...`. `@/components/ui/...` is the t0 tree, which the rest of the docs app draws.
- The menu color of a preset is drawn as ui.shadcn.com's preview draws it. The compiled stylesheets hold the rule of `cn-menu-translucent` only inside an element with `data-menu-color` of a translucent menu (`TRANSLUCENT_GATE` in `scripts/create-preview.ts`), which the preview surface carries. Every other page draws its menus translucent, as the default preset does, by a rule of `projects/docs/src/content.css`. `create/menu-color.ts` puts `dark` on every `cn-menu-target` of the preview while the menu is inverted, and gives it the preset's dark tokens.
- A breakpoint that a style file uses must be in `FRAMED` of `scripts/create-preview.ts`. It says at which window widths the preview is that wide, because ui.shadcn.com draws the preview in a frame.
- Nothing outside `/create` draws from `generated/`. ui.shadcn.com draws some pages in rhea and others in new-york-v4. The docs app draws every page in its own style.
- The preview draws the icon library of the preset. `scripts/gen-create-preview.ts` writes each icon of the copy as a pair, `<svg *previewLucide lucideX …/>` and `<svg *previewIcon="'<the four names>'; let icon" [t0Icon]="icon" …/>`, and the data of each library into `generated/icons/<library>.ts`. `create/preview-icons.ts` shows one of the pair, and loads the data of a library through `lazy()` when that library is chosen.
- The default preset, `DEFAULT_PRESET` of `packages/theme`, is the t0 style in Inter with translucent menus, and its code is `t0001000082`. `SHADCN_PRESET` is shadcn's default, rhea with solid menus. The codes read and write against it, so a code from before t0 was the default, and a code of shadcn's, still means what it did. `basePresetOf` gives the `init` of each of shadcn's styles that preset, and t0's its own. The docs site itself stays in Geist, which `projects/docs/src/site-tokens.css` sets, and the create page declares the latin faces of the fonts of its pickers in `create/preview-fonts.css`, which the browser fetches only for the fonts the preview draws.

## CI and agent verification

CI answers one question: does a change break what it touches? An agent answers a second one before it hands work off: does anything far from the change move differently? `scripts/affected.ts` reads the diff and the imports, and gives each test to one of the two.

| Checks | CI | `pnpm verify <name>` | `pnpm verify --changed` |
| --- | --- | --- | --- |
| Type check, docs build | When the app or the registry changed | | |
| Tests of `scripts`, `packages`, `verification/parity` and the rest that read the repo from disk | Always, whole | | |
| Registry specs, K3 and K4 among them | The ones whose imports reach the change | Of the component | Of each changed component |
| Docs specs, K5 among them | When the app or the registry changed | Of the component | Of each changed component |
| K1, K2 and K6 | Every component, when the app or the registry changed | Of the component | Of each changed component |
| Fail proofs, `--prove` | `dialog` alone, to check the gate itself | With `--prove` | Of each changed component |
| `verification/layout` | When the app or the registry changed, and the preview pages that draw the change | | The preview pages that draw the change |
| `verification/motion`, tests that draw the changed part themselves | Yes, up to four machines | | Yes |
| `verification/motion`, tests that reach it only through another part | No. The summary of the run lists them | | Yes |

- So a change of `button` runs its own motion test and those of the pages that draw a button in CI, and the rest of the pages that hold a button somewhere are yours. Nothing but `pnpm verify --changed` runs those, so say in your hand-off that it passed.
- A change the script cannot place, such as a stylesheet, the lockfile, the config or a generator, runs everything in CI. A new kind of file does too, until `scripts/affected.ts` has a rule for it.
- On a pull request CI compares with its base. On `main` it compares with the last commit whose run passed, so a test that failed runs again with each push until it passes.
- `pnpm exec tsx scripts/affected.ts --base origin/main --working-tree` prints the choice and runs nothing. Starting the CI workflow by hand runs everything CI can run, every motion test among it.

## Worktrees

A new worktree needs one command before `pnpm verify <name>` works:

```bash
pnpm install --frozen-lockfile --offline
```

It took 1.7 to 2.0 seconds in three runs on the maintainer's Mac with a warm pnpm store. The `--offline` flag fails when the store lacks a package, so drop it on a machine that has never installed this repo. `pnpm parity` and `pnpm test:packages` also need Chromium, which `pnpm exec playwright install chromium` downloads once per machine into Playwright's cache, outside the repo. The scroll-fade test in `packages/theme/src/motion/compile.test.ts` compares computed masks in it.

## Tests on a shared machine

Several agents test on one Mac, each in its own worktree, so a whole `ng test` project runs one at a time across all worktrees. `pnpm test:registry`, `pnpm test:docs`, both of them inside `pnpm test`, and the registry and docs steps of `pnpm verify` with no name wait for a lock that `scripts/test-lock.ts` keeps under the system temp folder. `pnpm test:packages`, `pnpm verify <name>` and `pnpm verify --paths` do not wait, because they run a few files. A run that holds the lock uses one vitest worker per core but one, at most 8, unless `VITEST_MAX_WORKERS` is set. A command that waits prints two lines on stderr, and a command that does not wait prints neither:

```text
test-lock: waiting for pid 49965 (ng test registry --watch=false in /path/to/worktree), which has held the test lock for 12s. This is a queue, not a hang.
test-lock: got the test lock after waiting 95s.
```

Wait for the second line and do not start the command again. After 45 minutes the command exits 2 with `test-lock: gave up after waiting`, and has run nothing. `T0_TEST_LOCK_WAIT_S` sets another limit in seconds.

## Test timeouts

A timeout in a spec is what the test may take on the maintainer's Mac. Write it as `scaled(ms)` from `projects/registry/testing/timeouts.ts`, which multiplies it by `T0_TEST_TIMEOUT_SCALE`. CI sets that to 3, because GitHub's runner is 2.4 to 2.8 times slower per core. Unset, it is 1.

## Dependencies and aliases

Only the orchestrator of a port edits `package.json`, `pnpm-lock.yaml`, `tsconfig.json`, `angular.json` and `.gitignore`.

| Alias | Folder |
| --- | --- |
| `@/components/ui/*` | `projects/registry/styles/ui-sdk-nova/ui/*`, and `ui-sdk-t0` in the build of the docs app, written from `projects/registry/src/ui/*` |
| `@/components/example` | `projects/registry/src/components/example.ts` |
| `@/blocks/*` | `projects/registry/src/blocks/*` |
| `@/examples/*` | `projects/registry/src/examples/*` |
| `@/lib/*` | `projects/registry/src/lib/*` |

Import a chart part from its own path, such as `@unovis/ts/components/line`, and load `shiki` and chart code lazily. The root `@unovis/ts` entry pulls in map and graph code, and the docs build fails when the initial bundle passes 1 MB.

## Initial bundle

`scripts/initial-chunk.test.ts` builds the docs app inside `pnpm test` and fails when a file under `projects/registry/src/ui/` or `projects/docs/src/app/examples/` ships in the initial script. The shell's own components are listed in `ALLOWED` in `scripts/initial-chunk.ts`, each with a reason. Load anything else with `lazy()`, as the next section says. A part the shell needs on every page, such as the command menu, the mobile nav or the toaster, loads after first render through `whenIdle()` from the same file. Do not use `@defer`: its runtime adds about 11 kB to the initial script. `pnpm exec tsx scripts/initial-chunk.ts` runs the check alone and prints the import chain of each leak. Import from `packages/theme/src/<file>` in code the shell loads eagerly, because the `@t0/theme` barrel adds 57 kB.

The docs app has two stylesheets. `projects/docs/src/styles.css` is in the initial bundle and reads only the sources the shell draws before a route loads, so a shell file in a new folder needs an `@source` there. `content.css` holds every rule, those of `styles.css` among them. `angular.json` builds it with `inject: false`, which keeps it out of the initial bundle, and `index.html` links it in `<body>`, after the link the build adds to `<head>`. Both start with `shared.css`. `scripts/stylesheets.ts` checks a build inside `pnpm test`: the content link follows the shell link, every class of the shell sheet has a rule in the content sheet, and the content sheet is at most `CONTENT_LIMIT`, 640,000 bytes. `pnpm exec tsx scripts/stylesheets.ts dist/docs/browser` runs it alone.

## Lazy files and deploys

A build renames every script it changed, so a tab opened before a deploy asks for files the new build does not have. Two things keep that tab working.

Every lazy load of the docs app goes through `lazy()` in `projects/docs/src/app/shell/lazy.ts`. Write `lazy(() => import('./x'))`, or `page()` and `titled()` for a route in `app.routes.ts`. A load that fails reloads the tab once per build, to the address the visitor was going to. When the file is still missing, the shell draws an alert with a Reload button, and a preview draws its own. `verification/layout/stale-build.test.ts` checks it in Chromium.

A deploy builds for the public address, checks the build, and stages it:

```bash
T0_REGISTRY_URL=https://t0-ui.dev pnpm registry:build
pnpm build
pnpm exec tsx scripts/check-public-build.ts --url https://t0-ui.dev
pnpm exec tsx scripts/stage-public-build.ts --new dist/docs/browser --earlier <staging folder of an earlier deploy>... --out <deploy folder>/dist/docs/browser
pnpm exec tsx scripts/build-init-function.ts --out <deploy folder>/api
cp vercel.json <deploy folder>
```

`check-public-build.ts` fails when the registry or `llms.txt` names a local server, when `r/registry.json` names another address, or when a page or a script says the registry is not deployed. `stage-public-build.ts` copies the new build and adds every content-hashed script, style and font of the earlier deploys that it lacks. It never overwrites a file and copies no file whose name has no hash. `<deploy folder>` starts empty, and is what you deploy.

`build-init-function.ts` writes `api/init.mjs`, the one function of the site. `vercel.json` sends `/r/init?preset=<code>[&primary=<L C H>]` to it, and it answers the `init` item of that preset: its style, icon library, theme and fonts. That is the setup command of `/create`. `scripts/init-preset.ts` is its source and `scripts/init-files.ts` writes the two files a preset changes, for it and for the static `init` items, so neither may read a file. The bundle holds the `init.json` and the address of the build in `dist/docs/browser`. The `buildCommand` of `vercel.json` fails a deploy without it. `pnpm start` does not answer `/r/init`; `pnpm registry:check --preset <code>` does, with the same bundle.

The build writes `content.css` with no hash in its name. The staging folder holds it as `content-<hash>.css`, and its `index.html` links that name. So each `--earlier` is the staging folder of a deploy, not the build it was made from, and the script refuses a folder whose `index.html` links a stylesheet with no hash.

`vercel.json` uses Vercel's `routes` and puts the one-year immutable cache after `{ "handle": "hit" }`. That route runs only for a file that exists, so the 404 of a missing hashed file is never cached and a stale tab can fetch it again. `scripts/vercel-config.test.ts` fails when a `Cache-Control` route runs before the hit handle or the `index.html` fallback catches a file name, and `scripts/vercel-cache.test.ts` fails when the cache route and `isContentHashed` in `stage-public-build.ts` disagree on any file of a staged build.
