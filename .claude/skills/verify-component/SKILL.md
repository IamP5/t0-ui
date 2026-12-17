---
name: verify-component
description: Verifies one t0-ui registry component with one command, `pnpm exec tsx scripts/verify.ts <name>`, or a whole change with `--changed`, and explains how to write the rules it runs. Covers six rule kinds - text contrast (K1), class tokens that compile (K2), the contract of every part under every combination of inputs (K3), every reachable keyboard and pointer state of the composed component (K4), a demo and a lab that an agent can use through ui-sdk's bridge (K5), and class tokens that match shadcn's own source (K6) - plus part coverage against shadcn. Use when adding or changing anything under projects/registry/src/ui, when porting a shadcn component, when a `*.verify.spec.ts` fails, and before handing off a component.
---

# Verify a component

One command checks one component. It passes only when every rule kind the component needs is present, holds, and (with `--prove`) has been seen to fail on a broken copy of the real part.

```bash
pnpm exec tsx scripts/verify.ts <name>            # every rule of one component, 10 to 20 seconds
pnpm exec tsx scripts/verify.ts <name> --prove    # also break it on purpose, about a second more
```

Before you hand off, run the command for the whole change:

```bash
pnpm verify --changed    # verify <name> --prove for each changed component, then the browser tests the change reaches
```

CI does not run all of those browser tests. It leaves the motion tests that reach the change only through another part to this command, and nothing else runs them. AGENTS.md, "CI and agent verification", says which check runs where. Report the last line of this command in your hand-off.

`<name>` is the folder under `projects/registry/src/ui/`. The folder takes the shadcn name, and its parts keep the ui-sdk names: `dropdown-menu` exports `Menu` and `MenuItem`, and the `shadcnNames` row in `dropdown-menu.meta.json` maps shadcn's `DropdownMenu*` exports to them.

"Formal" here means each rule checks every case in a stated scope, and its pass line says the scope and the bound. None of this is a proof or a model checker run on the TypeScript: no verifier runs on these sources, so the rules run the real parts.

## The six rule kinds

| Kind | Property | Harm when it breaks | Where the rule lives | Scope of a pass |
| ---- | -------- | ------------------- | -------------------- | --------------- |
| K1 text contrast | Every text color a part draws reaches 4.5:1 on the surface under it | People cannot read the text | `verification/text-contrast/model/<name>.ts`. Its own skill: `verify-text-contrast` | Every built-in palette, light and dark, every variant and state combination, in each of the eight styles |
| K2 class tokens | Every class token the component writes compiles to CSS under the real stylesheet | A typo such as `itmes-center` or `text-brand` draws nothing and no test fails | Nothing to write. `verification/class-tokens/check.ts` reads the sources | Every token in every class position of the folder in each of the eight styles, of its demo and its lab, and of every const, table and function those positions import from another file of the repo. No bound |
| K3 contract | For every combination of the finite inputs, each part has its role, accessible name, `data-slot`, attributes and classes | A variant draws as another, an input is not forwarded, a control has no name | `projects/registry/src/ui/<name>/<name>.verify.spec.ts` | The full product of the axes you list. No bound. First render in jsdom |
| K4 states | In every state the composed component can reach by keys and clicks, focus and ARIA invariants hold and the page agrees with a small reference model | Focus lost or trapped, a popup that does not close, `aria-expanded` that lies | The same spec file | Every state reachable with the steps you list from your fixture, to depth 8 and 400 states unless you say otherwise. jsdom |
| K5 agent-ready | In the demo and the lab, an agent finds every control by name through ui-sdk's bridge, each name means one control, and no control is a plain element | An agent cannot fill or press a control, or acts on the wrong one | Nothing to write. `projects/docs/src/app/examples/agent-ready.spec.ts` renders `<name>-demo.ts` and `<name>-lab.ts` | Every entry of the bridge, every native interactive element, and every element with a widget role, a place in the tab order, a `summary` in a `details`, `contenteditable` or a click listener, in the first render of the demo and of the lab. jsdom |
| K6 class fidelity | Every class token a part writes, a `cn-*` name or a utility, is the token shadcn writes for the part it stands in for, or a recorded reason says why not | A height, a focus ring or a disabled style differs from shadcn and no test fails, because a spec that takes its expected classes from the part's own cva agrees with any change | Nothing to write when the part matches. A difference on purpose is a row of `classDifferences` in `<name>.meta.json`. `verification/class-fidelity/check.ts` reads the sources | Every token of every part of the folder, per part and per cva variant value, counted, with the tokens a part imports from another file of the repo. No bound |

**Which kinds apply.** `projects/registry/shadcn-map.json` lists them per shadcn name under `rules`. The first line of `verify <name>` prints them. K4 is asked of every component that opens, closes, selects, or moves focus. A folder that is not a shadcn name needs K2 and K3. K1 also runs whenever `verification/text-contrast/model/<name>.ts` exists. K5 runs for every component. K6 runs for every folder that ports a shadcn name.

## Add the rules for a component

`verify <name>` also runs the steps every component needs, so have these in place first: `<name>.ts` and `<name>.spec.ts` in the folder, `<name>.meta.json`, `projects/docs/src/app/examples/<name>-demo.ts` and `<name>-lab.ts`, and for K1 `verification/text-contrast/model/<name>.ts`. Run `verify <name>` early: each missing piece is one line that says what to add.

Create `projects/registry/src/ui/<name>/<name>.verify.spec.ts`. Copy `button/button.verify.spec.ts` for K3 alone, `dialog/dialog.verify.spec.ts` for K3 and K4. The helpers are in `projects/registry/testing/`. Start the file with the property and the harm, one sentence each.

### K2

K2 needs no file from you. It reads every class position of the folder, its demo and its lab: each argument of `cn()`, `clsx()`, `twMerge()` and `cva()`, each `class`, `[class]`, `[class.x]` and `[ngClass]` of a host binding or a template, and every const, member, function and lookup table those name.

A name that a class position imports is read where it is declared:

- The module is a file of this repo, by a relative path or by an alias of `tsconfig.json` such as `@/lib/*`, `@/components/ui/*` or `@t0/theme/*`. K2 opens the file and reads the declaration with the rules of a local name: a string, a `cn()` or `cva()` result, a lookup table, a function. It follows `export { a as b } from`, `export * from` and a const that names another import, through any number of files. A call of an imported cva function reads every string of that function.
- The tokens count as tokens of the importing file. `pnpm verify input-group` checks the `inputClasses` that `input-group.ts` imports from `input`. A dead token is reported once, at the file and line where it is written, with the line that imports it:

  ```text
  projects/registry/src/lib/extra.ts:1  rounded-nonee
    in EXTRA, which projects/registry/src/ui/table/table.ts:67 imports as EXTRA, under tailwindcss …
  ```

- The module is a package that `node_modules` holds, or a module of Node. It has no source token, so K2 reads nothing and says nothing. No alias names it and it is not a relative path, so it is never a file of this repo.
- Anything else is `OUT OF STEP` with the file, the line and the name: a file or an export K2 does not find, a package that is not installed, and a declaration that is not a class value, which is a class, a type or an enum. `Box.classes` of an imported class and `EXTRA.replace(…)` of an imported string are reported too.

`--prove` breaks a token that an import reached in the file that declares it, in memory, and the check of the importing file must report it.

### K3

```ts
import { attrs, forkPart, withHost } from '../../../testing/mount';
import { catches, holds } from '../../../testing/rule';
import { allOf, checkVariants, type Combination, type PartContract } from '../../../testing/variants';

const axes = {
  variant: [undefined, ...allOf<BadgeVariant>()(['default', 'secondary', 'outline'])],
  userClass: [undefined, 'px-9'],
} as const;
type Inputs = Combination<typeof axes>;
const template = (inputs: Inputs) => `<span t0Badge ${attrs({ variant: inputs.variant, class: inputs.userClass })}>New</span>`;
const parts = ({ variant = 'default', userClass }: Inputs): PartContract[] => [
  { part: 'Badge', selector: '[data-slot="badge"]', slot: 'badge', attributes: { 'data-variant': variant },
    classes: cn(badgeVariants({ variant }), userClass).split(' ') },
];

it('K3: holds its contract for every combination of inputs', async ({ task }) => {
  holds(task, await checkVariants({ component: 'badge', axes, imports: [Badge], template, parts }));
});
```

- List every finite input as an axis, with `undefined` for "not set". `allOf<Union>()([...])` stops compiling when the cva gains or loses a value, so the product cannot go stale.
- `parts` says what each part must look like in that combination. Give `role` and `name` for every part that has a role: a plain `span` has none, a link or button does. Fields are in `PartContract` in `testing/variants.ts`: `role`, `name`, `slot`, `attributes` (`null` means absent), `classes`, `absent`, `count`.
- Give one `checkVariants` call per group of parts whose inputs vary together. The product of all axes is rendered, so keep unrelated axes in separate calls: 7 x 9 x 2 x 2 x 2 = 504 renders take half a second.
- `pattern: '<name>'` adds ui-sdk's `checkPattern` to each combination. Use it only for a primitive this repo defines itself with `definePrimitive`. A part that wraps a ui-sdk directive must not pass it, and its specs must not call `checkPattern`: ui-sdk tests its own components, and its testing guide says not to run the check on them. The `pattern-check` convention flags both.
- `prepare` runs after the render, for a part that shows only once opened.
- An input a part binds in its template, such as `[shortcut]="shortcut()"` on the `uiToastRegion` inside `ToastRegion`, needs no axis to be guarded against deletion. The `declared-is-read` convention refuses a part that declares an `input()` or `model()` and never reads it, or an `output()` and never emits it. A read is `name()` in the part's own template or host bindings, `this.name` in its class body, or `<part>.name()` in another part of the same file that injects it. The convention does not say the input reaches the right element, so an axis is still the way to check where it lands.

### K4

```ts
import { COMMON } from '../../../testing/invariants';
import { click, explore, press, type Model } from '../../../testing/explore';
import { mount } from '../../../testing/mount';

const result = await explore({
  component: 'dialog',
  mount: () => mount(fixture, imports),
  start: [press('Tab'), press('Tab')],          // put focus on the trigger
  steps: [press('Enter'), press('Escape'), press('Tab'), click('Cancel', control('Cancel'))],
  invariants: [...COMMON, openDialogIsNamed],
  model,
});
holds(task, result);
```

- The explorer mounts the fixture fresh for every (state, step) pair and replays the shortest path, on a fake clock. Two states are the same when `ariaSnapshot` prints the same text: roles, state attributes, what ARIA references point to, values, and where focus is.
- **Nothing outlives a mount.** The fake clock covers timers, frames, `Date` and `performance`. Before each mount the explorer destroys the last one and lets a minute pass (`BETWEEN_MOUNTS_MS`), so a time ui-sdk keeps for the whole page, such as the 400ms after a tooltip closes, has run out. Each mount starts with the pointer away from every part. Do not fake the clock or reset the pointer in a spec.
- **Steps** are the alphabet: `press`, `click`, `hover`, `unhover`, `clickOutside`, `wait(ms)`. List every key the WAI-ARIA pattern names for the component, and every control a pointer can reach. A `wait` step makes a delay (a tooltip, a typeahead reset) a state.
- **Pointer steps carry coordinates.** jsdom puts every box at the origin, so `click` and `hover` send the pointer to (0, 0), and `unhover` and `clickOutside` send it to (500, 500) on the body. ui-sdk reads the coordinates to tell whether the pointer left a hover-opened popup, so a popup that opens on `hover` closes on `unhover`.
- **Invariants.** `COMMON` in `testing/invariants.ts` holds for any component that is not a popup menu. Add the component's own in the spec, in the same shape (`openDialogIsNamed` in the dialog spec). `COMMON` reads the page to tell a modal popup from one that is not: Tab that closes a popup must put focus back on the trigger only when the popup has `aria-modal="true"`. Tab out of a non-modal dialog or a listbox moves on through the page, and the model says where it lands.
- **Menus.** A popup menu takes `MENU` in place of `COMMON`: a dropdown menu, a context menu, the menus of a menubar. Its items all have `tabindex="-1"`, so `MENU` leaves out the one-tab-stop invariant. It adds two: focus stays in the open menu, and a key that closes a menu puts focus on its trigger. For a submenu, that key is Escape or ArrowLeft, and a key that closes every menu at once answers to the outermost trigger. `MENU` finds a menu's trigger by `aria-controls` and checks nothing for a menu no trigger names, so a new menu spec confirms the attribute on its real parts, as `dropdown-menu.verify.spec.ts` does.
- **Model.** A few lines that say what the component should do, written from the WAI-ARIA pattern and the ui-sdk docs, not from the DOM: `initial`, `next(state, stepName)`, and `view(body)` that reads the same shape from the page. The explorer compares them after every step. Without a model the rule checks invariants only, and its pass line says so by leaving out "agreement with the reference model".
- **Keep the state space finite.** A text input that accepts typing makes unbounded states: make it `readonly` in the fixture, or leave character keys out of the steps. If the search reaches the bound, `holds` fails with `did not finish`. Shrink the fixture or the steps. Raise `bound` only with a comment that says why.
- jsdom has no layout. A click on an element a backdrop would cover is possible there, so guard such a step with a `find` that returns `null` while the popup is open, as the dialog spec does.

### K5

K5 needs no file from you. It follows `.agents/skills/ui-sdk/references/agent-ready.md`, and the rule itself is `checkAgentReady` in `projects/registry/testing/agent.ts`. It renders the demo and the lab the way the docs tests do, builds one bridge with `createAgent`, and checks four things.

1. **Every entry has a name of its own.** An entry is a line of `agent.snapshot()` that is on the page. A snapshot stops at 100 components, so `pageEntries` reads the rest: it marks the elements it has read with `data-agent-hidden`, reads again, and takes the marks off. The rule fails when the bridge counts a component that no read reached. The rule leaves out `offPage` entries and the `more` and `closed` summaries. A label the bridge found in the text inside an element that has a role and no accessible name is not a name. The bridge labels a `<nav t0NavigationMenu>` with no `aria-label` after a trigger or a link inside it, such as `Docs`. The rule asks the element ui-sdk's `elementOf` gives for the entry: it has a name from `aria-label`, `aria-labelledby`, a `<label>`, `title`, a `legend`, `caption` or `figcaption` child, or from its content when its role is one WAI-ARIA names from content, such as a button, a link, a tab or an option. An element with no role, written or native, is a container that ui-sdk names after a part inside it by design, as a collapsible after its trigger and a field after its label, so the rule asks nothing of it.
2. **Every name means one control.** For each action an entry offers, the rule sends that step to the bridge by the entry's label. The bridge's `allow` refuses every step, so nothing runs. The bridge then either reports that the label `names N components`, or resolves the label and asks `allow` about one ref. The rule fails on the first answer, and when the ref is another entry's. The bridge decides, so its own rules apply: a label matches every label that holds its words, an exact match does not win, and a part such as a field around its input does not count against the control.
3. **No plain interactive element.** Every `button`, `a[href]`, `input`, `select` and `textarea` must be a ui-sdk part, unless it sits under `aria-hidden="true"` or `data-agent-hidden`. An element is a ui-sdk part when Angular created a directive or a component on it that `@ui-sdk/angular` exports, on its own or through `hostDirectives`. The rule reads them from the element's debug node. An element that a ui-sdk component renders in its own template also passes, such as the range input inside `uiSliderThumb`: ui-sdk made it, and the component's entry carries it. The debug node names the component whose template wrote the element, so an input you write beside a ui-sdk part, or as the content of one, is still yours and still fails. `data-slot` does not count, because a plain t0 part sets it by hand. `uiFieldControl` alone does not count either. A native control on a primitive this repo defines with `definePrimitive`, such as the `<select>` of `native-select`, passes when the bridge itself shows it: the element is the one ui-sdk's `elementOf` gives for an entry of the snapshot, and that entry has a name and offers an action. A disabled entry offers none, so it passes only when another entry of the same kind on the page offers one. The rule reads the bridge and not the source, so a primitive with no `agent` key passes only if the bridge still takes one of its methods for an action by its name.
   The same is asked of an element that is not a native control and presents itself as one: an element whose `role` is one WAI-ARIA places under `widget` (`button`, `link`, `checkbox`, `tab`, `menuitem`, `option`, `slider`, `textbox`, `combobox`, `gridcell` and the rest of `WIDGET_ROLES` in `testing/agent.ts`), and an element with a `tabindex` of 0 or more and no role. Three more make a control with no role and no tabindex: a `summary` directly inside a `details`, an element with `contenteditable` that is not `"false"`, and an element with a click listener. The rule reads click listeners from the element's debug node, which lists those of a template, `(click)="…"`, and of a host binding. Roles of structure, landmarks and live regions, such as `status`, `alert`, `presentation`, `group`, `list` and `img`, make no control and pass. So do `role="link"` with `aria-disabled="true"`, which the current page of a breadcrumb has, and `tabindex="-1"` alone, as long as the element has no click listener.
4. **The demo or the lab shows the component to an agent.** When a part of the component forwards a ui-sdk output, one of the component's parts in the demo or in the lab must belong to an entry of the bridge. The rule matches the part's `data-slot` to the entry's kind, so `dialog-trigger` belongs to a `dialog` entry. The lab counts because a shadcn demo can leave the part out: badge's has no link, so `t0BadgeLink` is in its lab only. A component with no such part, such as `card`, owes no entry.

Fix a failure in the demo, the lab or the component.

| Failure | Fix |
| ------- | --- |
| `1 button entry has no name` | Give the control visible text, a `<label>`, or `aria-label`. Hide a decorative one with `aria-hidden="true"` |
| `"Save" names 2 components when a step sends press: button "Save", button "Save draft"` | Give each control a word the others lack, such as a verb or the name of its row. Every word of one label must not appear in another |
| `<a> "Blog" is a plain a, which an agent cannot see` | Put a t0 part built on ui-sdk on the element: `t0Button` on a button or a link, `t0Input`, `t0Textarea`. If the part itself is plain, such as a link badge, compose the ui-sdk directive in its `hostDirectives` |
| `<div> "Plain" has role="button" and is not a ui-sdk part` | Use the t0 part that ships the role, such as `t0Button`. Nobody hand-writes a role a ui-sdk primitive ships |
| `<span> "Hint" takes focus with tabindex="0" and has no role and is not a ui-sdk part` | Take the element out of the tab order, or make it the ui-sdk part it stands for |
| `<div> "Click me" listens for a click and is not a ui-sdk part` | Write a `<button t0Button>`, or put the listener on the t0 part that is the control |
| `<div> "Type" takes typing through contenteditable and is not a ui-sdk part` | Use `t0Input` or `t0Textarea` |
| `<summary> "More" is a summary, which opens and closes its details, and is not a ui-sdk part` | Use `t0Collapsible` or `t0Accordion` |
| `navigation-menu "Docs" has no name of its own: its <nav> has no aria-label, aria-labelledby or label, and takes no name from its content, so the bridge took the label from the text inside it` | Give the component `aria-label`, or `aria-labelledby` that points at a visible label |
| `<select> "Plan" is the element of a mute-select entry that offers no action` | The element is on a primitive of this repo, and the bridge offers no action for it. End its `definePrimitive` with an `agent` key that lists its actions |
| `<select> "Region" is the element of a disabled native-select entry, and no native-select entry on the page takes an action` | Render an enabled one beside it in the demo or the lab |
| `no entry of the bridge belongs to a part of <name>` | Use the part in the demo, or in the lab when shadcn's demo has none, and keep its ui-sdk directive in `hostDirectives` |

A line that starts with `RECORDED` is a failure that was on `main` when K5 landed. `verification/agent-ready/recorded.ts` lists them by component. The step passes while the component fails exactly as recorded, so `main` stays green, and `pnpm test` fails on any other failure and on a recorded line that no longer happens. Never add a line to get a pass. When you fix one, delete its line in the same change.

`--prove` runs the rule on twenty-one broken pages built from real parts: an unnamed control, two controls whose names collide, a name inside the name of another kind of control, a plain button, a plain link, a bare input that carries only `uiFieldControl`, an input written beside a ui-sdk slider, an input written as the content of its thumb, a bare select, a select that writes a primitive's `data-slot` by hand, a select on a primitive with no `agent` key and no method the bridge takes for an action, a div with `role="button"`, a span with `tabindex="0"` and no role, an unnamed select on `native-select`'s primitive, a disabled one with no enabled one beside it, a div with `(click)`, a div with `contenteditable="true"`, one with the bare attribute, a `details` with its `summary`, a `role="group"` with `(click)`, and a navigation menu with no `aria-label`. Five more pages must pass: ui-sdk's own slider input, an enabled and a disabled `t0NativeSelect`, a page with a ui-sdk part that renders `role="button"`, a breadcrumb's current page, a `role="status"` and a `tabindex="-1"`, a navigation menu named `Main`, and a page with `(click)` on a `t0Button` and on a `uiButton`, a `summary` outside a `details` and `contenteditable="false"`. For a component that owes an entry, it also runs check 4 on a demo and a lab with no parts. Each must fail, and the step prints `PROVED n/n`.

The `agent-test` convention is separate from K5. It asks the component's own spec to build a bridge with `createAgent`, read `snapshot()` and call `act`, because K5 never runs an action. `agentEntries` and `probeBridge` from `testing/agent.ts` count as the read and the bridge.

### K6

K6 needs no file from you while the part writes shadcn's classes. It compares the class tokens of each part in `projects/registry/src/ui/<name>/` with `projects/registry/shadcn-classes.json`. That file holds every class token of shadcn's 62 components by part and by cva variant value, and under `rules` the tokens each `cn-*` name stands for in the nova style. `scripts/gen-shadcn-classes.ts --clone <path to apps/v4>` wrote it once from shadcn's source. `pnpm verify` reads the file and never the clone.

A part writes what shadcn's source writes: the `cn-*` names, which say how the part looks, and the utilities beside them, which say how it is laid out and how it behaves. K6 compares a name with a name and a utility with a utility. What a name draws is not in the component. It is in `projects/registry/src/styles/style-<name>.css`, one file per style, which `scripts/gen-styles.ts --clone <path to apps/v4>` writes from shadcn's file, the house table and `projects/registry/style-patches.json`. So:

- To change how a part looks, add a patch to `style-patches.json` and run `gen-styles.ts`. Never write the utility beside the name, and never edit a style file. `scripts/gen-styles.test.ts` holds the nova file to the nova rules of `shadcn-classes.json` and the patches, and `scripts/style-invariant.test.ts` holds the nova tree to the tokens each part had before the style files.
- A patch has a `kind`, a `name` or a list of names, and a `why`. When the part differs from shadcn's in structure, write a rewrite, which applies to all eight styles whatever value each carries: `variant` (`from`, `to`) for the attribute a state sets, such as `data-[state=on]` to `data-pressed`, `selector` (`from`, `to`) for text inside a variant, `utility` (`from` as a pattern, `to` as tokens) for a kind of utility, or `tokens` (`remove`, `add`) for exact tokens every style has. When the change is about how a style looks, such as a K1 contrast fix, write `look` with `styles`, `remove`, `add` and, in `beside`, the other tokens the judgement rests on. Name every style K1 measured the fix in, and write the measured ratio in `why`. `remove` may be empty when the fix adds a token. An entry of `to` in a `utility` patch may end in `$&`, the utility that matched. The generator fails when a patch does not apply in a style it is for. `scripts/style-patches.ts` holds the format.
- To give a name shadcn does not have a rule, write a fragment in `projects/registry/style-additions` and run `pnpm exec tsx scripts/gen-style-additions.ts`. It needs no clone. The `README.md` of that folder describes a fragment.
- A part writes a name only when one of the eight styles has a rule for it. `projects/registry/style-report.json` lists those under `ruled`. A name the house table rewrites is written as what the table gives: `font-heading` for `cn-font-heading`.
- The other rules read the components with each name written out, from the trees `pnpm gen` writes under `projects/registry/styles/ui-sdk-<style>/ui/` and git ignores. K1 and K2 read the tree of each of the eight styles in turn, and print one verdict per style and `ALL STYLES` at the end. The specs and the docs app read the nova tree. A K1 mutation and a K2 mutation name text of the nova tree, and a K2 report names the tree of the style it is about.
- A step that fails in one style names it: `---- style rhea ----` is above its lines. Run that style alone with `pnpm exec tsx verification/text-contrast/check.ts --only <name> --style rhea`, or the same flag on `verification/class-tokens/check.ts`. A token that is dead or a pair that fails in rhea and not in nova comes from `projects/registry/src/styles/style-rhea.css`, so the fix is a patch, not an edit of the component.
- The specs run in nova only. A tree differs from the source only in a string that holds a `cn-*` name, which `scripts/style-trees.test.ts` pins, so what a spec drives is the same in every style. A class token a spec expects is nova's.

How it compares:

- A local part is compared with the shadcn part it stands in for: the same name, or the name a `shadcnNames` row pairs it with. `MenuItem` in `dropdown-menu` is compared with `DropdownMenuItem`.
- The grain is one part, and for a cva function one variant value: `buttonVariants size=lg`, `buttonVariants base`. Tokens are counted, so a part that writes `flex` on its host and on an inner element must find it twice in shadcn's part. Order does not count, and neither does which element of the part a token is on.
- A const that three parts name gives its tokens to all three.
- A part gets the tokens of every name it imports, read as K2 reads them: a const, a table or a function of `src/lib`, of another folder under `src/ui`, or of any other file of the repo. Moving a class list to another file changes nothing in the comparison. So a part that writes the classes of another component has them counted against shadcn's part. shadcn's `InputGroupInput` renders its `Input`, whose classes are in `input.tsx`. t0's part writes `inputClasses` of `input` itself, and one `classDifferences` row of `input-group.meta.json` lists those tokens under `t0` with that reason. When `inputClasses` changes, the row no longer says exactly what differs and `input-group` fails until the row is updated.
- A call of a cva function gives the calling part nothing when K6 compares that function as a part of its own: a function of the same folder, or of another folder that ports a shadcn name, such as `buttonVariants` of `button` called by `InputGroupButton`. A call of a cva function declared anywhere else gives the calling part every token of that function.
- A shadcn part with classes and no local part is printed as `NOT COMPARED` and does not fail K6. Part coverage judges it. The line says why nothing is paired with it: no `shadcnNames` row names it, or its row holds more backticked names in one cell than in the other, so it pairs none. A row pairs names by position, so keep only the selector of the stand-in in backticks under `t0`. A shadcn part whose classes draw nothing, such as one `cn-*` name with no rule in any style, is not printed. A local part that stands in for no shadcn part fails on every token until a row records them.

A failure names the part, the tokens only one side writes, and the row that would record them:

```text
buttonVariants size=lg: shadcn writes, t0 does not: cn-button-size-lg
buttonVariants size=lg: t0 writes, shadcn does not: h-9
    {"part": "buttonVariants", "variant": "size=lg", "shadcn": ["cn-button-size-lg"], "t0": ["h-9"], "reason": ""}
```

Fix it one of two ways. Make the part write shadcn's token. Or, when t0 differs on purpose in layout or behaviour, paste the row into `classDifferences` of `<name>.meta.json` and write its reason. A difference in what a name draws is a patch of `style-patches.json`, not a row.

**A `classDifferences` row.**

```json
{ "part": "DropdownMenuItem", "shadcn": ["data-inset:pl-7"], "t0": ["data-inset:ps-7"], "reason": "Logical properties, so the rows mirror in right-to-left text." }
```

| Field | Value |
| ----- | ----- |
| `part` | shadcn's name of the part, such as `DropdownMenuItem` or `buttonVariants`. The t0 class name for a part shadcn does not have. A list of names when the same difference holds in each. `"*"` for every part where it holds |
| `variant` | Only for a cva function: `base`, `compound`, or `<axis>=<value>` such as `size=lg`. Leave it out and the row may hold in any of them |
| `shadcn` | The tokens shadcn writes there and t0 does not. One token per entry, no backticks, `[]` for none |
| `t0` | The tokens t0 writes there and shadcn does not, in the same form |
| `reason` | Why t0 differs. Required |

Write shadcn's tokens as the failure prints them, which is after the house table: `data-disabled:opacity-50`, not `disabled:opacity-50`. A row must say exactly what differs. A row that accounts for nothing fails the step, so when you fix a difference, delete its row in the same change. A row in the old form, with prose and backticks in `shadcn` and `t0`, fails with a line that shows this form.

**The house table.** `verification/class-fidelity/house.ts` lists the differences that are decisions of this repo and hold in every component, each with its reason. A row there turns shadcn's token into the token t0 must write, before the comparison, so no component repeats it in its meta.json:

| shadcn | t0 |
| ------ | -- |
| `cn-menu-target`, `cn-menu-translucent` | nothing |
| `disabled:` and `aria-disabled:` variants | `data-disabled:` |
| `data-horizontal`, `data-vertical` in a variant | `data-[orientation=horizontal]`, `data-[orientation=vertical]` |
| `cn-font-heading` | `font-heading` |
| `animate-in`, `animate-out` | `motion-presence` |
| `fade-in-*`, `fade-out-*` | `motion-fade` |
| `zoom-in-*`, `zoom-out-*` | `motion-zoom` |
| `slide-in-from-*`, `slide-out-to-*` | `motion-slide` |
| `duration-*` on a part that has `animate-in` or `animate-out` | nothing |
| A class that names a physical side (`pl-2`, `right-3`, `rounded-r-md`, `border-l-0`, `text-left`, `ml-auto`), `translate-x-*`, `space-x-*`, `divide-x-*`, `cursor-w-resize`, `cn-rtl-flip` | What `shadcn add` writes for it with `rtl: true`: `ps-2`, `end-3`, `rounded-e-md`, `border-s-0`, `text-start`, `ms-auto`; the same token with an `rtl:` token beside it; `rtl:rotate-180` |

A token of shadcn's that the part writes as it is stays as it is: a native input may keep `disabled:`. The last row is the exception: a part that keeps `pl-2` fails, because it must lay out right to left too. `verification/class-fidelity/rtl.ts` is shadcn's transform, and `pnpm exec tsx verification/class-fidelity/rtl-apply.ts <name>` writes it into the parts and the `classDifferences` rows of a folder. `--prove` also writes the physical token back in place of each rewritten one and requires the rule to fail. The table never excuses a token of t0's, so dropping `motion-fade` from a popup still fails. A row there hides a difference in every component. Add one only when three or more components need it and the decision is already written in `projects/registry/src/agent/guide.md`, `AGENTS.md` or a meta.json. Everything else is a row of the component.

A line that starts with `RECORDED` is a failure that was on `main` when K6 landed. `verification/class-fidelity/recorded.ts` lists them by component, and `verification/class-fidelity/findings/<name>.md` has them per part. The step passes while the component fails exactly as recorded, and fails on any other difference and on a recorded line that no longer happens. A component that is not listed must pass, so a new port is never added there. Never add a line to get a pass. When you fix a difference, delete or shorten its line in the same change.

`--prove` changes every class token of the folder in turn, by writing `zz-` before it, and then drops it, in a copy of the source in memory. A token that a part imports is changed and dropped in the file that declares it. The step must fail both times for each token, and it prints `PROVED n/n`.

### Fail proofs

Each kind needs one test or more whose title starts with `catches a broken`. It runs the same rule on a fork of a real part and ends in `catches(task, result, /the failure you expect/)`.

```ts
it('catches a broken class binding: a Badge that does not bind its classes to the host', async ({ task }) => {
  const Broken = forkPart(Badge, withHost('[class]', undefined));
  catches(task, await checkVariants({ component: 'badge', axes, imports: [Broken], template, parts }),
    /variant=secondary, .*lacks the class bg-secondary/);
});
```

`forkPart(part, change)` copies the real part: same constructor, members, selector and decorator config, with one thing changed. Changes in `testing/mount.ts`: `withoutInput`, `withoutOutput`, `withoutHostDirective`, `withHost`, `withTemplate`. Use `swap(imports, Real, Broken)` when the imports are a list. Break the part the way the property guards against: an input not forwarded, a ui-sdk directive not composed, a host binding dropped. Never break the fixture, the contract, the model or an invariant: `catches` refuses a run that rendered no fork, and `holds` refuses one that did.

K1 proofs are the `mutations` in `verification/text-contrast/model/<name>.ts` (see `verify-text-contrast`), which `--prove` applies in nova, and in every style a break of the style file that needs nothing written: a text color of a rule the component names is drawn at 20% opacity. K2 needs none written: `--prove` breaks every token of the component in turn, in memory, in the tree of each style, and requires each to be reported. A step with proofs prints one `PROVED n/n` line per style. K5 needs none written either: its broken pages are in `agent-ready.spec.ts`. K6 needs none written: `--prove` changes and drops every token of the component in turn.

## Read the result

Each step prints `PASS`, `FAIL`, `OUT OF STEP` or `SKIP`, then what it covered or found. The last line and the exit code give the verdict.

| Last line | Exit | Meaning |
| --------- | ---- | ------- |
| `VERIFIED <name> in Ns: …` | 0 | Every step passed. The lines above say what each covered |
| `FAILED <name> …` | 1 | A rule found a defect, a required rule kind is missing, or a part is not covered |
| `OUT OF STEP <name> …` | 2 | A rule or the harness lost track of the code. No result of that step is valid |

A K3 failure names the part, the combination and the difference: `Button [variant=outline, size=sm, …]: data-variant is "default", expected "outline"`. A K4 failure names the invariant or `reference model`, what the page shows, and the steps from a fresh mount: `steps: press Enter -> click Cancel`. Replay those steps by hand in `pnpm start` on the component's docs page to see it.

## Real defect or harness error

**Harness errors. Fix the rule or report the harness, never the component.**

- `OUT OF STEP` on any step.
- A message that starts with `HARNESS:`. It says what the helper could not do: a break that changes nothing, a part with no decorator config, a contract with a name and no role.
- `NONDETERMINISTIC`: replaying the same steps gave two different pages. Something keeps state between mounts that the explorer does not reset: it resets the clock, `Date` and `performance` included, and the pointer. Look for state the fixture or a module keeps, and report it with the trace. It is not a pass and not a component defect.
- `did not finish`: the K4 search hit its bound. The fixture or the steps make too many states.
- `does not render: NG0…` in a K3 failure of a fork: the break removed something Angular needs to build the part. Pick a smaller break.
- `the broken fork was NOT caught`: the rule cannot see that break. Strengthen the rule (add the attribute, the invariant or the model transition), or pick a break the property is about. Do not delete the proof.
- K5 `HARNESS: the bridge did not say what "…" names`: the bridge answered a step in words the rule does not know. Report it with the message. The rule reads `names N components` and the ref in `Label (c3)` from ui-sdk's error text.
- K2 `OUT OF STEP: cannot follow …`: a class position holds an expression the reader cannot follow. Write the classes as a literal, a `cn()` call, a const or a lookup table. The same holds for an imported name: `names X of '<module>', which is not an export the check finds` means the import leads to no const, table or function in a file of this repo, and the line names the file that holds the expression, which is the imported file when the expression is there. Only if that is not possible, excuse it with the reason in `verification/class-tokens/allow/<name>.ts` (shapes in `verification/class-tokens/model.ts`).
- K1 `OUT OF STEP`, `cannot read the classes in <file>:<line>`: the K1 reader follows string literals, `cn(...)`, `a ? b : c`, `a && b`, top-level consts and `cva(...)`. It stops on any other way of writing a color class and never skips one. Rewrite the classes in a shape it follows. The table is in `verify-text-contrast` under "What the reader follows".
- K1 `OUT OF STEP`, `puts a background on the part's ::before`, `on a child with data-slot="x"` or `cannot compute the relative color`: the K1 reader reads a background on a pseudo-element, a class a parent writes for a child, and a relative color in some forms only, and stops on the others. The forms are in `verify-text-contrast` under "Classes that color another element" and "Colors the reader computes".

**Real defects. Report them. Fix the component only if that is your task.**

- K1 `NEW`: a text color below 4.5:1. Judge and record it as the `verify-text-contrast` skill says. Never record it to get a pass.
- K2 `DEAD`: the token compiles to nothing. A marker class with no CSS on purpose goes in `allow/<name>.ts` with why.
- A K3 failure on the real part where the contract is what shadcn and the ui-sdk docs say.
- A K4 violation on the real parts. First check the model against the WAI-ARIA pattern: if the model is wrong, fix the model and say so. If the page is wrong, it is a defect. A defect in ui-sdk behavior is still a finding: report it with the trace, and do not weaken the invariant or the model to pass.
- A K5 failure, recorded or not. First read what the bridge said: the message quotes it.
- `NOT COVERED` in part coverage.
- `no K3 rule` / `no K4 fail proof`: the work is not done.

Do not make a failure pass by removing an axis value, a step, an invariant or a model transition. If a property truly does not apply, say why in the spec next to where it is left out.

## Part coverage

`projects/registry/shadcn-map.json` lists, for each of the 62 shadcn names, the names its React file exports and its cva variant values. It is a coverage map, not a naming authority: parts keep ui-sdk names (`TabsTab`, `DialogBackdrop`, `MenuItem`). Each shadcn export must have one of:

1. a local export of the same name;
2. a mapping in `shadcnNames` in `<name>.meta.json`. A row that lists the same number of backticked names on both sides pairs them in order, and a pair also maps by prefix: `` `DropdownMenu` `` to `` `t0Menu` `` covers `DropdownMenuItem` by `MenuItem`;
3. a recorded reason: a row whose `shadcn` text names the export in backticks, and whose `t0` text says what to use, or why there is none. For a variant value, name `` `axis=value` ``.

```json
"shadcnNames": [{ "shadcn": "`TabsTrigger`, `TabsContent`", "t0": "`t0TabsTab`, `t0TabsPanel`" }]
```

These rows also become the "names that differ from shadcn/ui" table in the agent guide, so write them for a reader.

## Other commands

```bash
pnpm exec tsx scripts/verify.ts --paths <files, folders or globs>   # K2 and the specs there, for code outside src/ui. K2 is skipped when the paths name specs only
pnpm exec tsx scripts/verify.ts --changed --base <ref>              # what changed since another commit than origin/main
pnpm exec tsx scripts/verify.ts                                     # every component, every test, coverage
pnpm exec tsx scripts/verify.ts --expect-all                        # the same, and fail while a shadcn name has no folder
T0_SHARED=1 pnpm exec tsx scripts/verify.ts <name>                  # skip the demo render, K5 and the registry dry build
pnpm exec tsx verification/class-tokens/check.ts --only <name> --tokens   # list every class token K2 read, in nova
pnpm exec tsx verification/class-tokens/check.ts --only <name> --style rhea   # K2 in one style, or in every style with --style all
pnpm exec tsx scripts/class-override.ts --style all                       # where a consumer's class loses to a part's, in every style
pnpm exec tsx verification/class-fidelity/check.ts --only <name>          # K6 alone: each difference from shadcn with the row that records it
```

Use `T0_SHARED=1` when another worker's half-done component breaks the docs build or the registry build: those three steps compile every component. Run without it before you hand off.

Tool versions come from `pnpm-lock.yaml`. Nothing here needs the network, and only `--changed` needs a browser: Playwright's Chromium.

## What a pass does not cover

- `verify <name>` opens no browser. `verify --changed` does, for motion and for the preview frames.
- Painted style, layout, positioning, collision, the top layer, scroll lock, real focus rings, CSS that hides, and frames inside an animation. jsdom has none of these. "Hidden" means the `hidden` attribute, `inert` or `aria-hidden="true"`.
- K3: the first render only, and only the axes and attributes the contract lists.
- K4: only states reachable with the listed steps from the one fixture. Pointer steps are clicks and hovers on listed elements, not drags or touch. Screen reader announcements are not read, only roles, names and states.
- K2: classes an app passes in at run time, classes a package of `node_modules` writes, and whether a token's CSS is the CSS meant.
- K6: the demo and the lab, which element inside a part a token is on, the order of tokens, a shadcn part with no local part, classes ui-sdk or the browser adds at run time, and whether a recorded reason is a good one. It compares tokens as text. It does not open a page in right to left.
- K5: the first render only, so a control that shows after a click is checked only if the demo or the lab renders it closed in the page. It runs no action: the component's own agent test does. An entry that offers no action, such as a disabled control, is not asked what its name means. An element that no Angular template made has no directives, so it counts as plain. A click listener that code adds with `addEventListener` is not in the debug node, so the rule does not see it. A label the bridge takes from outside the entry's element, such as a heading above it, is not told from a name of its own.
- Right to left, server rendering and hydration.

## Coverage record and sync point

| Part of the harness | Describes | In |
| ------------------- | --------- | -- |
| `verification/class-tokens/extract.ts` | Where class tokens are written: `cn`, `clsx`, `twMerge`, `cva`, host and template `class` bindings, the consts and tables they name | `projects/registry/src/ui/*/*.ts`, `projects/registry/src/lib`, `projects/docs/src/app/examples/*-demo.ts` and `*-lab.ts` |
| `verification/class-tokens/stylesheet.ts` | The stylesheet a registry file and a docs file compile under | `projects/registry/src/styles/{theme,motion,typeset}.css`, `projects/docs/src/styles.css`, Tailwind 4.3.5 |
| `forkPart` in `projects/registry/testing/mount.ts` | The decorator config the JIT test build keeps on a class (`decorators`, `propDecorators`) | Angular 22.3 under `ng test registry` |
| `ariaSnapshot`, `SETTLE_MS`, `BETWEEN_MOUNTS_MS` in `testing/explore.ts` | The state attributes ui-sdk sets, the timers it schedules after an event, and the longest time it keeps for the whole page | `@ui-sdk/angular` 0.1.0-beta.25 |
| `COMMON`, `MENU` in `testing/invariants.ts` | Focus and ARIA rules of the WAI-ARIA patterns | every composed component |
| `<name>.verify.spec.ts` | One component's contract, fixture, steps and model | `projects/registry/src/ui/<name>/*.ts` |
| `checkAgentReady`, `probeBridge` in `testing/agent.ts` | What `snapshot`, `act` and `query` return, the words of a step's error, and the classes `@ui-sdk/angular` exports | `@ui-sdk/angular` 0.1.0-beta.25, `.agents/skills/ui-sdk/references/agent-ready.md` |
| `verification/agent-ready/recorded.ts` | The K5 failures on `main` | `projects/docs/src/app/examples/*-demo.ts` and `*-lab.ts` |
| `scripts/gen-shadcn-classes.ts`, `projects/registry/shadcn-classes.json` | Where shadcn writes class tokens: `className` and `classNames` on JSX, `cn()`, `cva`, and the `@apply` list of each `cn-*` rule | shadcn-ui/ui at `c666d3c`, `apps/v4/registry/bases/ui-sdk/ui/*.tsx` and `registry/styles/style-nova.css` |
| `extractUnits` in `verification/class-tokens/extract.ts` | Which part reaches which class token: each class and each cva function of a file, read on its own | `projects/registry/src/ui/*/*.ts` |
| `scripts/gen-styles.ts`, `projects/registry/style-patches.json`, `projects/registry/src/styles/style-*.css` | What each `cn-*` name draws in each style, and where t0's rule differs from shadcn's | shadcn-ui/ui at `c666d3c`, `apps/v4/registry/styles/style-*.css` |
| `scripts/gen-style-additions.ts`, `scripts/style-additions.ts`, `projects/registry/style-additions/*.json` | What a `cn-*` name that shadcn does not have draws in each style | The rules above the marker in `projects/registry/src/styles/style-*.css` |
| `scripts/style-transform.ts`, `scripts/style-trees.ts` | The components with each name written out, one tree per style under `projects/registry/styles/` | `projects/registry/src/ui/*/*.ts` and the style files |
| `verification/class-fidelity/house.ts` | The differences from shadcn that hold in every component | `projects/registry/src/agent/guide.md`, `projects/registry/src/styles/motion.css`, `@ui-sdk/angular` 0.1.0-beta.25 |
| `verification/class-fidelity/recorded.ts` | The K6 failures on `main` | `projects/registry/src/ui/*/*.ts` and `*.meta.json` |
| `judge`, `cover` in `scripts/verify.ts` | Which kinds a component needs and which shadcn parts it covers | `projects/registry/shadcn-map.json`, `<name>.meta.json` |

Last confirmed against the code at commit `12e8a16`, with the harness files added on top of it, on 2026-12-06. When Angular, `@ui-sdk/angular` or Tailwind changes version, or a row's files change shape, rerun `pnpm exec tsx scripts/verify.ts --prove` and `pnpm exec tsx verification/class-tokens/check.ts --prove`, re-read the row against the code, and only then move this commit forward. A `<name>.verify.spec.ts` is kept in step by its own component: change the part, rerun `verify <name> --prove`, and update the contract or the model in the same change.
