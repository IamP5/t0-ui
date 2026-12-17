# t0-ui

t0-ui is an Angular design system in the shadcn style. You copy a component into your app with the shadcn CLI, and from then on the file is yours to edit.

[ui-sdk](https://ui-sdk.dev) (`@ui-sdk/angular`) supplies the behavior, the keyboard support, and the ARIA attributes. t0-ui adds four things on top:

- **Styled components.** Each one wraps the ui-sdk parts and styles them with Tailwind CSS 4.
- **A theme engine.** A preset of eight choices compiles to the shadcn color variables for light and dark mode. For every built-in palette, the engine keeps text at a contrast ratio of 4.5 to 1 or higher.
- **Typesets.** One class styles rendered markdown and long text.
- **A motion foundation.** Every animation reads CSS variables, so you can retune all motion from one place.

`@ui-sdk/angular` is a beta. Its API can change between releases, so this repo pins an exact version.

## Use t0-ui in an app

The site and the docs are at [t0-ui.dev](https://t0-ui.dev). The registry is served from the same address, so the shadcn CLI installs from it directly.

t0-ui is a beta. [Known issues](https://t0-ui.dev/docs/known-issues) lists what it does not do yet.

Your app needs Angular 21 or 22 and Tailwind CSS 4. To start a new app, run `npx @angular/cli@22.3.0 new my-app --style=tailwind --ssr=false`.

1. Add the path alias to `compilerOptions` in `tsconfig.json`:

	```json
	"paths": { "@/*": ["./src/*"] }
	```

2. Set up the app. This command replaces `src/styles.css`, so move any styles you need to keep into another file first.

	```bash
	npx shadcn@4.24.1 add https://t0-ui.dev/r/init.json --overwrite
	```

3. Add components by name. The `@t0` namespace comes from the `components.json` that step 2 writes. `@t0` is also listed in shadcn's [registry directory](https://ui.shadcn.com/docs/directory), so the CLI resolves it in a project without that entry, in the default style.

	```bash
	npx shadcn@4.24.1 add @t0/button @t0/dialog
	```

4. Import the classes from the copied file:

	```ts
	import { Button } from '@/app/components/ui/button/button';

	@Component({
		imports: [Button],
		template: `<button t0Button variant="outline">Save</button>`,
	})
	export class SaveButton {}
	```

[Installation](https://t0-ui.dev/docs/installation/angular) has the full setup for a new app and for an existing one.

## Customize

- **Theme.** Open [Create](https://t0-ui.dev/create). Pick a base color, accent, radius, fonts, shadow, tracking, and motion level, or set your own primary color. The page shows the result on live components and gives you one command that sets a new app up with it, in place of step 2, and the CSS to paste into `src/styles.css` of an app you have. The link in the address bar restores the same theme. A theme made for shadcn also works, because the variable names are the same.
- **Ready themes.** Run `npx shadcn@4.24.1 add @t0/theme-blue`. Every base color and accent has an item.
- **Motion.** Set `data-motion` to `none`, `subtle`, `default`, or `expressive` on any element to change the motion inside it. For finer control, set `--motion-speed` or `--motion-intensity`. Open [Motion](https://t0-ui.dev/motion) to try every setting.
- **Typeset.** Add `class="typeset typeset-docs"` to a container of rendered markdown. Open [Typeset](https://t0-ui.dev/typeset) to compare the presets.

## Use t0-ui with a coding agent

The registry serves a guide for agents at [t0-ui.dev/llms.txt](https://t0-ui.dev/llms.txt). The guide lists every component, selector, and rule, and the build generates it from the source.

To install the same guide into your app as a skill, run:

```bash
npx shadcn@4.24.1 add @t0/skill
```

## Work on this repo

You need pnpm and a Node.js that Angular CLI 22 supports: 22.22.3 or a later 22, 24.15 or a later 24, or 26 and later.

| Command | What it does |
| --- | --- |
| `pnpm install` | Install the dependencies |
| `pnpm start` | Serve the docs app at `http://localhost:4200` |
| `pnpm test` | Run every test |
| `pnpm typecheck` | Type-check the docs app and the specs |
| `pnpm tokens` | Regenerate the stylesheets in `projects/registry/src/styles/` |
| `pnpm registry:build` | Build the registry into `projects/docs/public/r/` and write `llms.txt` |
| `pnpm registry:check` | Install the registry into a new Angular app and build that app. With `--url <address>`, install from a deployed registry. With `--preset <code>`, set the app up from a code of the create page |

The components are in `projects/registry/src/ui/`, one folder for each.

To try a change to the registry in an app, run `pnpm registry:build` and `pnpm start`, then use `http://localhost:4200` in place of `https://t0-ui.dev` in the commands above. `pnpm registry:build` writes `http://localhost:4200` into the items unless `T0_REGISTRY_URL` names another address.

The rules for components, themes, and motion are checks in [scripts/conventions.ts](scripts/conventions.ts). `pnpm test` runs them, and each failure says what to do.

## Credits

- The color palettes are a copy of the shadcn/ui palettes, used under the MIT License.
- The typeset styles are adapted from shadcn/typeset, used under the MIT License.
- The motion foundation follows ideas from the Arc UI motion documentation.
