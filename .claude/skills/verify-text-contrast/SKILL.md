---
name: verify-text-contrast
description: Checks that every text color a t0-ui registry component draws reaches WCAG AA 4.5:1 on the surface under it, for every built-in palette in light and dark. Use after any change to a `text-*` or `bg-*` class in projects/registry/src/ui, after adding a component or part there, after a change to the theme engine or palettes in packages/theme/src/theme, and when asked whether a color pair is readable.
---

# Verify text contrast

**Property.** For each built-in palette (every base color with every accent), in light and in dark mode, every text color a registry component sets or inherits has a contrast ratio of 4.5:1 or more against the surface the component draws under it, in every state the component's classes describe.

**Harm when it breaks.** People cannot read the text, and the README's promise of 4.5:1 for every built-in palette is false for that component.

The check is exhaustive over a finite space: every palette, mode, cva variant, combination of state variants, and container. It is not a model checker or a proof, because nothing here depends on the order of events (ui-sdk owns behavior) and no verifier runs on these TypeScript sources. It runs the real `compileTheme()` and reads the real class strings.

## Where things live

Everything is under `verification/text-contrast/`.

| Path                                             | Holds                                                                                                                                                                    | Who edits it                                     |
| ------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------ |
| `model/<name>.ts`                                | One component's fragment: which of its parts hold text and what they sit inside, the breaks the check must catch, and when the fragment was last read against the source | Whoever adds or changes component `<name>`       |
| `findings/<style>/<name>.json`                   | The pairs below 4.5:1 that the roots in `model/<name>.ts` reach in that style. No file means none                                                                        | `check.ts --record --only <name> --style <style>`, never by hand |
| `model.ts`                                       | The shapes a fragment is written in, the containers `PAGE`, `CARD`, `POPOVER`, the loader, and the breaks of the theme engine and of the reader                          | Only a change to the check itself                |
| `check.ts`, `source.ts`, `color.ts`, `engine.ts`, `cascade.ts` | The check                                                                                                                                                  | Only a change to the check itself                |
| `cascade.test.ts`, `model.test.ts`, `check.test.ts`, `styles.test.ts` | Tests of `cascade.ts`, of `pairsNamed()`, of the whole check on a copy of `table/table.ts`, and of what a style may record. Run them with `pnpm exec vitest run --config vitest.packages.config.ts verification/text-contrast/` | Only a change to the check itself                |

`<name>` is the component's folder under `projects/registry/src/ui/`. A component there names its look with shadcn's `cn-*` names, and `pnpm gen` writes it once per style, with each name as the utilities of that style, into `projects/registry/styles/ui-sdk-<style>/ui/<name>/`. The check reads the copy of one style, nova unless `--style` names another, so a color it measures comes from the component's own utilities or from the rule of a name in `projects/registry/src/styles/style-<style>.css`. A mutation's `find` is text of the copy, and a line of the check names a file of the copy by `<name>/<file>`. The loader reads every file in `model/`, so a new fragment registers by existing. Adding a component touches `model/<name>.ts` and `findings/<style>/<name>.json` and no other file here, this skill included.

A finding belongs to the fragment whose root reaches it, not to the file the class is written in. A Button inside `CardFooter` is measured by `model/card.ts`, so its finding is in `findings/<style>/card.json`.

## The nine styles

A component ships in nine styles: t0, which t0 designs itself in `style-t0.css`, vega, nova, maia, lyra, mira, luma, sera and rhea, which is the one an app gets by default. Each gives a `cn-*` name its own utilities, so a pair that passes in nova can fail in rhea. `pnpm gen` writes one copy of the components per style, and the check measures the copy of one style against `findings/<style>/`.

```bash
pnpm exec tsx verification/text-contrast/check.ts --style rhea     # one style
pnpm exec tsx verification/text-contrast/check.ts --style all      # every style, one after the other
```

- No `--style` means nova. `--style all` prints `---- style <name> ----` above each style, ends with `ALL STYLES: …`, and exits with the worst exit of the eight. `pnpm verify` and `pnpm verify <name>` run it so. All eight take about twice as long as nova alone: 12 to 16 seconds against 6 on the maintainer's Mac under load.
- The fragments, their mutations and the fingerprints are written against the nova copy. A fragment must describe every style: when another style colors a part that nova leaves plain, the check is `OUT OF STEP` in that style, and the fix is in the fragment, such as a `slot` or a child. The fingerprint lines and the report of a `noText` entry that excuses nothing are printed for nova only.
- `--prove` with no `--style` applies the mutations, and it breaks the nova style file: for one `cn-*` name that the fragment's files write, a text color of its rule is drawn at 20% opacity, the files are written again in memory as `pnpm gen` writes them, and the check must report a new pair. `--prove --style <style>` makes that one break in the file of that style. A fragment whose names have no text color of their own in the style prints `nothing`, which is not a failure.
- A pair that fails in a style is fixed in `projects/registry/style-patches.json`, with a `look` patch that names the styles it was measured in and holds the ratio in `why`, then `pnpm exec tsx scripts/gen-styles.ts --clone <path to apps/v4>` and `pnpm gen`. When nova already has the fix and the style draws the same tokens, add the style to `styles` of that patch. `projects/registry/style-report.json` lists those under `lookNotApplied` with `sameTokens` true.
- A pair that fails on a name of `projects/registry/style-additions` is fixed in its fragment, under `styles` when one style has it, and is never recorded as a finding. Then run `pnpm exec tsx scripts/gen-style-additions.ts` and `pnpm gen`.
- A style may record a finding only when nova records the same part, text color and surface: the defects under "Findings fixed" that the project keeps on purpose. `styles.test.ts` fails when a style records another. `--record` takes one style, not `all`.

## Does my change need it

Run it when the change touches any of these.

| Area              | Files                                                     | What matters in them                                                                              |
| ----------------- | --------------------------------------------------------- | ------------------------------------------------------------------------------------------------- |
| Component classes | `projects/registry/src/ui/<name>/*.ts` except `*.spec.ts` | Any `text-*` or `bg-*` class, a new exported class, a new `cva` variant, a new class-string const |
| Theme engine      | `packages/theme/src/theme/contrast.ts`                    | `CONTRAST_PAIRS`, `MIN_TEXT_CONTRAST`, `guardContrast()`, `ensureContrast()`                      |
| Theme compile     | `packages/theme/src/theme/compile.ts`                     | `compileTheme()`, `COLOR_TOKENS`, the `body` rule in `themeToCss()`                               |
| Palettes          | `packages/theme/src/theme/palette-data.ts`, `preset.ts`   | `PALETTES`, `BASE_COLORS`, `ACCENTS`                                                              |

Spec files, the docs app, motion and typeset do not affect it.

## Run it

```bash
pnpm exec tsx verification/text-contrast/check.ts                  # every component
pnpm exec tsx verification/text-contrast/check.ts --only <name>    # one component
pnpm exec tsx verification/text-contrast/check.ts --prove          # show that the check can fail
```

On the maintainer's Mac under load the check took 6 seconds for nova and 12 to 16 for shadcn's eight styles, and `--prove` about two and a half minutes. With `--only <name>` each takes a few seconds. Tool versions come from `pnpm-lock.yaml` (`tsx`, `typescript`), so `pnpm install --frozen-lockfile` reproduces them.

`--only <name>` walks the roots in `model/<name>.ts`, checks that every color class in `projects/registry/src/ui/<name>/` is modeled, and compares with `findings/<style>/<name>.json`. Use it while you work on one component. Run the plain check before you hand off, because a part of yours can also sit inside another component's fragment.

Add `--pairs` to either form to list every pair it measures, lowest ratio first.

The palettes are measured with the subtle menu accent, the default of a preset. `--menu-accent bold` measures them with the bold one, which draws `--accent` as `--primary`, against the same findings. It is a measurement and not a gate: it cannot be used with `--record` or `--prove`, and `pnpm verify` does not run it. It reports 4 pairs as NEW that no element draws, `not-data-[variant=destructive]:focus:**:text-accent-foreground` of MenuItem and MenubarItem on the tint of a highlighted destructive item, because the reader does not know that the two variants exclude each other. With the subtle accent the same pairs pass. Any other NEW pair it prints is a real one. The check does not measure an inverted or a translucent menu.

## Read the result

The last line and the exit code say which case you are in.

| Last line                                                        | Exit | Meaning                                                                                                                                                        |
| ---------------------------------------------------------------- | ---- | -------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `PASS: every pair reaches 4.5:1 in <style>.`                     | 0    | Nothing is below 4.5:1.                                                                                                                                        |
| `UNCHANGED: nothing below 4.5:1 in <style> beyond the N open findings.` | 0 | Your change added no failing pair. The `OPEN` block lists pairs that already fail and are recorded under `findings/`. They are real, known defects, not noise. |
| `FAIL: the pairs below 4.5:1 in <style> differ from the recorded findings.` | 1 | See the `NEW`, `CHANGED` and `GONE` blocks.                                                                                                                    |
| `OUT OF STEP: the check does not describe the code`              | 2    | The check lost track of the sources. No contrast result is valid until this is fixed.                                                                          |
| `PROVED k/k in <style>: …` (`--prove`)                           | 0    | Every recorded break was caught.                                                                                                                               |
| `NOT PROVED in <style>: j/k caught.` (`--prove`)                 | 1    | The lines under it name each break the check missed, and why.                                                                                                  |

A finding reads like this:

```text
  text-primary-foreground on bg-primary/80
    light: worst 3.35:1 in neutral/green, up to 77 of 126 palettes below 4.5:1
      button/button.ts ButtonStyle [variant=default]: text-primary-foreground  on  hover:bg-primary/80
```

In words: a default Button under the pointer keeps its label in `--primary-foreground` while its background drops to `--primary` at 80% opacity, so the surface behind shows through. With base color neutral and accent green, in light mode, the label then has 3.35:1. It is below 4.5:1 in up to 77 of the 126 palettes.

- The first line is the text class and the layer right under it.
- `on  A over B` lists the backgrounds from the top down. `the container` means the page, a card, or a popover, dialog or menu.
- `text-x from Field` means the part sets no text color and inherits the one `Field` sets.
- `[variant=default]` is the cva variant.

To see one finding with your eyes, run `pnpm start`, open `/create`, pick the base color and accent the finding names, and put the component in the state the classes name.

The line under the summary is about sync, not contrast. `Every covered source matches…` means no source changed since its fragment was last read against it. `SOURCES CHANGED since these models were last confirmed` lists fragments to re-read. It does not change the exit code. See the sync point at the end.

## Real bug or modeling error

**`OUT OF STEP` is never a product bug.** The message names the file to edit. The usual cases:

- A part sets a color and is not in the model: add it to `roots` in `model/<name>.ts`, inside the part it is used in, or to `noText` if it never has text on or in it.
- A template in a decorator sets a color: move the classes to a class member so the check can read them, or add the class to `templateNoText` in `model/<name>.ts` if the element holds no text.
- `model: … has no …` or `names …, which does not exist`: the fragment names a class, member or file the source no longer has. Fix the fragment.
- `cannot follow how … builds its classes` and `cannot read the classes in <file>:<line>`: a color class is written in a shape or a place the reader does not follow. The first names the member, the second the expression. See "What the reader follows" below. Rewrite the classes in a shape it follows. Teach `alternatives()` in `source.ts` a new shape only when the component cannot be written otherwise. That edits the shared check, so say so in your reply.
- `holds only inside a part with data-slot="x", and no root places it there`: a class behind `in-data-[slot=x]:` or `[[data-slot=x]>&]:` is never measured. Add a root to `model/<name>.ts` with the part that has that slot as the parent, as `model/kbd.ts` does for a key inside a tooltip. For `[[data-slot=x]>&]:` the part must be right inside that parent.
- `cannot tell whether in-data-[slot=x] … holds inside …, whose host sets no data-slot`: a part above gets its `data-slot` from a ui-sdk primitive, so the source does not show it. Give that part its `slot` in the fragment. Take the value from the component's K3 rule, which asserts it on the rendered element.
- `gives … the slot "a", and its host sets data-slot="b"`: the fragment and the source disagree. Fix the one that is wrong.
- `cannot read the opacity in …`: a `text-*` or `bg-*` utility with a slash whose first half is not a color the reader knows. A font size with a line height, such as `text-sm/relaxed`, is read as no color.
- `cannot compute the relative color in …`: the check computes `oklch(from var(--token) L C H)` and no other relative color. See "Colors the reader computes" below. Write the color in that form, or as a `color-mix()` of two tokens.
- `sets … on a child with data-slot="x", and … places no part with that slot inside it`: a part writes a color for a child by `*:data-[slot=x]:` or `[&>[data-slot=x]]:`, and the fragment has no such child under it, so the class would never be measured. Add the child to that part's `children`, with its `slot` if a ui-sdk primitive sets it.
- `names a part by its data-slot in a form the check does not place`: the class reaches a slot through a descendant selector such as `[&_[data-slot=x]]:`. Write it as `*:data-[slot=x]:`, `**:data-[slot=x]:` or `[&>[data-slot=x]:hover]:`, or put the class on the child.
- `sets … on its <button> children, and … does not say which element … is on`: a part writes a background for its children by element, as `*:[button]:bg-background` does, and a part in its `children` has no `element`. Give every part in those `children` its `element`. List a part once for each element it is used on, such as a Button on `<button>` and on `<a>`. See "Classes that color another element" below.
- `sets … on its <button> children, and … places no part with element: 'button' inside it`: every child names an element and none is that one, so the class would never be measured. Add the child.
- `gives … the element "a", and its selector is button[…]`: the fragment and the source disagree. Fix the one that is wrong.
- `puts a background on an inner element in a form the check does not place`: the background reaches an element inside the part through `**:`, a selector such as `[&>button]:`, or a variant after the element, such as `*:[button]:hover:`. The check reads `*:[element]:` and `*:data-[slot=x]:`, alone or behind `[[data-slot=p]>&]:`. Write the class in one of those forms, or put the background on the child.
- `names the <button> children of the part in a form the check does not place, and the part gives those children a background`: the part writes `*:[button]:bg-…` and one more class for the same children in another form, such as `*:[button]:hover:text-…`. That class would be measured on the part's surface and not on the children's. Write it as `*:[button]:text-…`, or put it on the child.
- `cannot tell whether [[data-slot=x]>&] … holds right inside …, whose host sets no data-slot`: the part above gets its `data-slot` from a ui-sdk primitive. Give that part its `slot` in the fragment, as for `in-data-[slot=x]:`.
- `cannot tell where … stands in the cascade`: a class meets a `*:[element]:` class on one element, and `cascade.ts` cannot read one rule with one selector from the CSS Tailwind compiles for it. The message says why. Teach `declared()` or `specificity()` in `cascade.ts` the form. That edits the shared check, so say so in your reply.
- `cascade: …`: the check's reading of the cascade differs from the stylesheet Tailwind builds, or from a specificity the CSS standard states. A Tailwind upgrade can cause it. Fix `cascade.ts`. No result is valid until then.
- `puts a background on the part's ::before, and the check cannot tell that it stays beside the text`: the message names the class that keeps it from being a hairline, and after `Nor can it measure the text on it` the class that keeps it from being a surface. The check accepts a `before:` or `after:` background on a hairline beside the text, and measures the text on an opaque surface that is `absolute` inside a positioned part. See "A background on a pseudo-element" below. Write the pseudo-element in one of the two forms, or put the surface on the part or on an element of its own.
- `takes its color from var(--x), which the theme does not define`: a background such as `bg-(--color-bg)` gets its color at run time, so no palette holds it, and a root places the part where text can lie on it. If the part never has text on or in it, as the swatch of a chart series, list it under `noText` in `model/<name>.ts` with the reason and take it out of `roots`. Otherwise use a color the theme defines. See "Colors the reader computes" below.
- `cannot read the color in …: it is a CSS system color`, `draws a CSS system color on …` and `draws a theme color on a CSS system color`: a system color has no value in a palette. The check accepts one pair, unmeasured. See "System colors" below. Write the pair as shadcn does, both classes on one element under the same variants, or use theme tokens.
- `writes selection: in a form the check does not read` and `write selection: colors, one inside the other`: see "Selected text and placeholders" below.
- `cannot tell whether … sets a color`: a `text-*` or `bg-*` utility that is neither a color token nor on the non-color lists at the top of `source.ts`. If it is a typo in the component, that is a product bug to report. If it is a real utility, add it to the right list or teach `paintOf()` the color.
- `findings/<style>/<name>.json has no model/<name>.ts`: a findings file was left behind. Delete it or restore the fragment. A file or a folder right under `findings/` that is not a style is reported in the same way.

**`NEW` is a real bug unless one of these holds.** Check them in order.

1. The states cannot hold together. The check tries every combination of the variants on a part and its parents. When two active classes have variants that are not nested, such as `hover:` and `aria-expanded:`, it checks both as the winner. If the reported pair needs states that never coincide, add the combination to `impossible` in `model/<name>.ts` with a comment that says why.
2. The text is not on that surface. `roots` in the fragment says which part sits inside which. Compare it with the component's template and its demo in `projects/docs/src/app/examples/<name>-demo.ts`. If the nesting is wrong, fix `roots`.
3. It is not text. Icons and other graphics need 3:1, not 4.5:1. Classes that target `svg` or a `data-slot` containing `icon` are skipped already. A part that only ever holds an icon can go in `noText` with the reason.

If none holds, it is real. Tell the user, with the finding in words as above. Do not lower `AA` in `check.ts`, do not add the pair to `impossible`, do not move the part to `noText`, and do not run `--record` to make the failure go away. Fix the component or the palette guard only if the user asked you to change product code.

**`CHANGED` and `GONE`** mean a recorded finding moved. After a fix this is the goal: confirm that every `GONE` entry is one you meant to fix and that `CHANGED` entries got better, not worse, then record the new list.

**`NOT PROVED`** is about the fragment, not the product. `its find text occurs N times` means the source moved under a mutation: rewrite `find` so it matches the real class string once. `expected NEW, and the check ended …` means the break no longer breaks anything the model measures: either the model lost the part (fix the model) or the mutation was never a break (replace it with one that is). Never delete a mutation to get to `PROVED`.

## What the reader follows

The reader starts at a class member and follows these shapes. Each is in `--prove`.

| Written as                                                                                                                                                                                      | The reader                                                               |
| ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------ |
| A string literal, with or without `as const`                                                                                                                                                    | Reads it                                                                 |
| `cn(a, b)`, `computed(() => ...)`, an arrow body with `return`                                                                                                                                  | Reads every argument and every returned value                            |
| `a ? b : c`, `a \|\| b`, `a ?? b`                                                                                                                                                               | Measures both sides                                                      |
| `a && b`                                                                                                                                                                                        | Measures the part with `b` and without it                                |
| A top-level `const`, in the same file or imported by `@/components/ui/…`, `@/lib/…` or a relative path, renamed or not                                                                          | Follows it into its initializer, under the same rules                    |
| A `cva(...)` call with a string base and string variant values                                                                                                                                  | One alternative for each value of each axis that sets a color            |
| A template literal with `${}`, `+`, `[...].join(' ')`, an object of variants, a property of an object, a helper function, a getter or method, a `cva` base that is an array, `compoundVariants` | Stops with `OUT OF STEP` and names the file, the line and the expression |

Nothing is skipped without a message. After it has followed every member, the check lists every string literal with a color class in the component's folder, and in every project file outside `ui/` that those files import from, directly or through another such file. A literal that no modeled member led to is `OUT OF STEP`. Packages under `node_modules` are not read.

A variant is a state the check tries both ways, with these exceptions that the parts above decide:

- `group-…/name:` is a state of the nearest part above whose classes hold `group/name`. With no such part it stays a state of the part itself.
- `in-data-[slot=x]:` is on when a part above has `data-slot="x"` and off otherwise. A part's slot is the plain string its `host` sets, or the `slot` its fragment gives it.
- `[[data-slot=x]>&]:` is on when the part right above has `data-slot="x"` and off otherwise. It is off for a root, whose parent the fragment does not name.
- `data-[variant=x]:`, alone or inside `group-…/name:`, is on for the cva variant `x` of that part and off for the others, when the part's `host` binds `[attr.data-variant]` to the same expression its cva call takes for `variant`. The same holds for any other axis name. Without that binding it stays a state the check tries both ways.

`has-…:` and `not-…:` are states of the part itself. The check does not know that `not-data-[variant=destructive]:` and `data-[variant=destructive]:` exclude each other. List such a pair in `impossible` when it produces a pair no real state has.

## Colors the reader computes

| Written as                                                   | Computed as                                                                   |
| ------------------------------------------------------------ | ----------------------------------------------------------------------------- |
| `bg-primary`, `text-muted-foreground/70`                     | The palette's token, at that opacity                                          |
| `bg-black`, `bg-white`, `bg-transparent`                     | The fixed color, or no layer                                                  |
| `bg-[color-mix(in_oklab,var(--a)_12%,var(--b))]`, `in_oklch` | The mix of the two tokens in that space                                       |
| `bg-[oklch(from_var(--a)_0.93_calc(c*0.4)_h)]`               | The token's lightness, chroma, hue and alpha stand for `l`, `c`, `h`, `alpha` |

| `bg-(--muted)`, `bg-[var(--muted)]`, with or without `/50`   | The palette's token, when the variable is one the theme defines               |
| `bg-(--color-bg)`, `bg-[var(--color-bg)]`                    | Not computed: a variable the theme does not define has no value in a palette  |

A background from a variable the theme does not define is read, and what happens next depends on the model. On a part under `noText` the check passes it and prints nothing, because no text lies on it. On a part under `roots` the check stops with `OUT OF STEP` and names the variable, and it measures nothing on that part. It never guesses a color. A text color in that form, such as `text-(--color-fg)`, is `OUT OF STEP` everywhere.

A channel of a relative color is a number, a percentage, an angle in `deg` for the hue, `none`, one of the four keywords, or a `calc()` over numbers and keywords with `+ - * /` and parentheses. Lightness and alpha clamp to 0..1. Every other form is `OUT OF STEP`: another color function such as `rgb(from …)`, an origin that is not `var(--token)`, a unit or a function inside `calc()`, and a `+` or `-` with no space on both sides, which CSS drops. A relative color that gives chroma to a token with none is also refused, because browsers differ on the hue of such a color.

## System colors

`Canvas` and `CanvasText` are CSS system colors. The browser picks their values, so no palette holds them and the check cannot compute a ratio with one. CSS defines the two as a background and the text on it.

The check accepts `text-[CanvasText]` on `bg-[Canvas]` when both classes are on the same element under the same variants, and the text lies right on that background. It does not measure the pair. The summary line counts such pairs as `Not measured: N pairs of text-[CanvasText] on the bg-[Canvas] of the same element`, and `--pairs` lists each as `system colors, the browser picks both, not measured`.

Every other meeting of a system color and a color is `OUT OF STEP`:

- one of the two classes with the other missing, or the two under different variants;
- a theme text color on `bg-[Canvas]`, in any state, also when a part inside inherits or sets it;
- `text-[CanvasText]` on a theme background, also a translucent one over `bg-[Canvas]`;
- any other system color keyword, such as `Field` or `Highlight`, and the two the other way round.

A system color under a layer with no alpha is hidden, so the text on that layer is measured as usual. An opaque `selection:bg-primary` over an option's `bg-[Canvas]` is the case in `native-select`.

## Selected text and placeholders

`selection:` colors the `::selection` of the part and of everything inside it. The check reads it as what the browser paints on selected text, not as a state of the part:

- A `selection:text-*` color is measured on the `selection:bg-*` of the same part, over the surface of the part the text is in. It is never measured on the part's own background alone, unless the part writes no `selection:bg-*`.
- With a `selection:bg-*` and no `selection:text-*`, the text keeps its color and is measured on the selection background.
- A `placeholder:` color and a `file:` color are never measured on a `selection:` background: a person cannot select a placeholder or a file button. A placeholder is measured on the part's own surface in each state of the part.
- A part inside takes the `selection:` colors of the part above. The pair then reads `selection:text-x from Part`.

`OUT OF STEP`: a variant after `selection:`, `selection:` behind a variant that names another element, and two parts with `selection:` colors where one is inside the other. In the last case the order of the two rules in the stylesheet decides, and the check does not read it.

## Classes that color another element

A class a part writes for a child it names is measured on that child, in the part's `children`, and not on the part. The child is named by its `data-slot` or by its element. Three forms are read:

| Written on the parent                            | Applies to                                                          |
| ------------------------------------------------ | ------------------------------------------------------------------- |
| `*:data-[slot=x]:bg-…`, `*:data-[slot=x]:text-…` | The child part with `data-slot="x"`                                 |
| `*:data-[slot=x]:hover:bg-…`                     | The same child. A variant after the slot is a state of the child    |
| `**:data-[slot=x]:bg-…`, `**:data-[slot=x]:text-…` | Each part with `data-slot="x"` at any depth below                 |
| `[&>[data-slot=x]:is(button,a):hover]:bg-…`      | The same child. The pseudo-classes after the slot are a state of it |
| `*:[button]:bg-…`                                | Each child part whose fragment gives it `element: 'button'`         |

Variants before the selector, such as `dark:`, are states of the parent. `[[data-slot=p]>&]:` before it is decided by the part right above the parent, as "What the reader follows" says, so shadcn's `[[data-slot=code-block]>&]:*:[button]:bg-background` applies to the buttons of a `CodeBlockActions` right inside the code block and not to those of one inside the header.

**A child named by its `data-slot`.** The class beats a class of the child that has no variant, as the selector's specificity does. Against a class of the child with other variants the check measures both. A `data-[slot=y]:` class of the child itself is for an element whose slot a ui-sdk primitive replaced, so it and the parent's classes never apply together. A pair measured this way names both parts: `BubbleContent in Bubble [variant=tinted]`.

**A child named by its element.** The data shape has three parts.

- The class. `*:[element]:` with a background is read as a class for the children, with no variant after the element. Once a part gives the children of one element a background, its `*:[element]:text-…` classes go to the same children. With no such background, a text color such as `*:[a]:hover:text-…` stays a text color of the part's own content, measured on the part's surface, as before.
- The model. Every part in the `children` of the part that writes the class takes `element`, the element it is rendered on. A child with `element: 'button'` gets the class. A child with another element, such as `element: 'a'`, does not, and reads as it does anywhere else. A child with no `element` stops the check, so no child is assumed to match or to miss. A part used on two elements is listed once for each. Where the part's decorator `selector` names an element in each alternative, such as `button[t0CodeBlockCopyButton]`, the check compares `element` with it.
- The pairs. The class is one more rule on the child's element, beside the child's own classes. One declaration wins, so the child's background is either the parent's class or one of its own, never both. The surface under the child's text is the winner, over the surfaces of the parts above. `cascade.ts` picks the winner among the classes that hold in a state: `!important` first, then the specificity of the selector Tailwind compiles for each class, then the later rule in Tailwind's stylesheet. It compiles each class with the registry's stylesheets, so `dark:` is the selector `theme.css` defines. A pair names the element: `ButtonStyle <button> [variant=default]`.

What that gives for a Button, read from the compiled CSS:

| Class on the element                                                            | Selector Tailwind compiles                             | Specificity |
| ------------------------------------------------------------------------------- | ------------------------------------------------------ | ----------- |
| `bg-primary`                                                                    | `.bg-primary`                                          | (0,1,0)     |
| `*:[button]:bg-background` on the parent                                        | `:is(.parent > *):is(button)`                          | (0,1,1)     |
| `hover:bg-primary/80`, `dark:bg-input/30`, `aria-expanded:bg-muted`             | `.x:hover`, `.x:is(.dark *)`, `.x[aria-expanded="true"]` | (0,2,0)     |
| `[[data-slot=code-block]>&]:*:[button]:bg-background` on the parent             | `:is([data-slot=code-block] > .parent > *):is(button)` | (0,2,1)     |
| `dark:hover:bg-input/50`                                                        | `.x:is(.dark *):hover`                                 | (0,3,0)     |

So inside `CodeBlockActions` right inside a code block, a default Button on `<button>` has `bg-background` at rest and under the pointer, and its `text-primary-foreground` label is measured on that. An outline Button there takes `dark:hover:bg-input/50` in dark mode under the pointer and `bg-background` in every other state. A Button on `<a>` keeps its own backgrounds.

Any other background on an inner element is `OUT OF STEP`: `**:[button]:`, a selector such as `[&>button]:`, and a variant after the element, such as `*:[button]:hover:`.

## A background on a pseudo-element

A class with `before:` or `after:` colors a pseudo-element of the part. A text color there is measured on the part's surface. A background there is read in two forms.

**A line beside the text.** It is accepted, and not measured, when all of these hold:

- The part is `flex` or `inline-flex`, so the pseudo-element is a flex item in flow.
- The pseudo-element has `h-px` or `w-px`.
- Every other class on it is flex sizing (`flex-1`, `min-w-0`, `shrink-0`, `self-center`), a margin that is not negative, a radius or a color.

`--pairs` lists each accepted line as `line beside the text, not measured`.

**A surface inside the part.** shadcn's calendar day writes `data-range-start:after:absolute data-range-start:after:inset-y-0 data-range-start:after:right-0 data-range-start:after:w-4 data-range-start:after:bg-muted` on a `relative` cell. The check takes such a background as one more layer over the part's own background, in the states where its variants hold. It measures the text of the part, and of every part inside it, twice in those states: beside the pseudo-element and on it. That needs no geometry, and the color need not be one the part has. A pair on it reads `text-foreground on data-range-start:after:bg-muted over data-range-start:bg-muted over page`. The check reads the surface when all of these hold:

- The pseudo-element has `absolute`, and the part has `relative`, `absolute`, `fixed` or `sticky` with no variant, so the part is its containing block.
- Every other class on it is an inset that is not negative (`inset-0`, `inset-y-0`, `right-0`, `top-2`), a size (`w-4`, `h-full`, `size-2`), a z-index, a radius or a color the reader reads.
- The color is opaque in every palette of the modes the class holds in. The text is then on that color or hidden by it. A translucent one over the text would tint the text, which the check does not compute.

**A strip along one edge.** sera's Alert draws its accent with `after:absolute after:-inset-y-px after:-start-px after:w-0.5`. Such a background is accepted like a line beside the text, and not measured, when the part is positioned, the pseudo-element is `absolute`, spans one axis, starts at one edge of the other axis or one pixel outside it, is at most 4px thick (`w-px`, `w-0.5`, `w-1`, or the same heights), and the part's padding on that side is at least as wide, so no text lies on it.

Variants before `before:` or `after:` are states of the part. Any other background on a pseudo-element is `OUT OF STEP`, with the class that decides it: a negative inset or margin, `after:opacity-50`, a blend mode, a transform, a part that is not positioned, a color with an opacity, or a variant written after `before:`. The check never accepts a form it cannot decide.

## Add a component

1. Write `verification/text-contrast/model/<name>.ts`. Copy the nearest existing fragment: `model/badge.ts` for one part, `model/card.ts` for nested parts with a Button inside, `model/dropdown-menu.ts` for parts shared by two roots, `model/switch.ts` for a component with no text.

   ```ts
   import { ANYWHERE, part, type Confirmed, type Mutation, type Root } from '../model';

   export const roots: readonly Root[] = [{ ...part('badge/badge.ts', 'Badge'), on: ANYWHERE }];

   export const mutations: readonly Mutation[] = [
     {
       name: 'the default Badge names a text color that is not a theme token',
       file: 'badge/badge.ts',
       find: "default: 'bg-primary text-primary-foreground ",
       replace: "default: 'bg-primary text-brand ",
       expect: 'OUT OF STEP',
     },
   ];

   export const confirmed: Confirmed = { fingerprint: '…', commit: '…' };
   ```

   - A part an app can place anywhere takes `on: ANYWHERE`. A part that draws its own surface, such as a popup, takes `on: [PAGE]`. A part that lives inside another goes in that part's `children`.
   - A part that holds buttons lists `BUTTON` from `./button` in its `children`.
   - A part whose `data-slot` comes from a ui-sdk primitive takes `slot: '<value>'` when a part inside it has an `in-data-[slot=…]:` color class.
   - A part that colors a child by `*:data-[slot=x]:` or `[&>[data-slot=x]]:` lists that child in its `children`. The check then measures the child once for each variant of the part.
   - A part that gives its children a background by element, as `*:[button]:bg-…` does, gives every part in its `children` an `element`: `{ ...BUTTON, element: 'button' }`, and `{ ...BUTTON, element: 'a' }` beside it when the part also holds links that look like buttons.
   - A part that takes its background from a variable the theme does not define, such as `bg-(--color-bg)` on the swatch of a chart series, goes in `noText` with the reason and not in `roots`. A root with such a class is `OUT OF STEP`.
   - Optional exports: `noText`, `templateNoText`, `impossible`. Their shapes are in `model.ts`.
   - A component that sets no `text-*` or `bg-*` color needs no fragment.

2. Run `check.ts --only <name>` until it is not `OUT OF STEP`. Judge each `NEW` pair as above.
3. Write at least one mutation. It replaces `find`, which must occur exactly once, with `replace` in a real source file one of your parts names. Break the real class string of a real part the way the property guards against: lower an opacity, swap a text token, drop a state class. Use `expect: 'NEW'` when a pair must drop below 4.5:1 and `expect: 'OUT OF STEP'` when the check must lose track.
4. Run `check.ts --prove --only <name>`. It must print `PROVED`.
5. Set `confirmed.fingerprint` to the `Covered sources fingerprint:` that `--only <name>` prints, and `confirmed.commit` to `git rev-parse --short HEAD`.
6. Run the plain check and the plain `--prove`.

## When the change is intended

- **You fixed a finding.** Run the check, confirm the list only shrank, then run `check.ts --record --only <name> --style <style>` for the fragment that owned it, in each style the fix changed, and commit the findings files with the fix. The file is removed when no finding is left.
- **A new failing pair is accepted as a known defect.** Only when the user, or the plan you work under, accepts it: run `check.ts --record --only <name>`, with `--style <style>` for a style other than nova. Say in your reply which pairs you recorded. Plain `--record` rewrites every findings file of the style, so use it only for a change to the check itself.
- **You changed a part's classes.** If a mutation's `find` no longer matches, update it. Re-read the fragment against the source, then move `confirmed` forward.
- **You added a palette, base color or accent.** Nothing to update. The check reads `BASE_COLORS`, `ACCENTS` and `PALETTES` on every run.
- **You changed `CONTRAST_PAIRS` or the guard.** No fragment changes. The check measures what the components draw, whatever the guard does. If `--prove` no longer catches an engine break, update `ENGINE_MUTATIONS` in `model.ts`.

## Show that the check can fail

A check that has never failed proves nothing. Every break the check must catch is data, and `--prove` replays all of them on every run.

- Each fragment's `mutations` break that component's source. `--prove` reads the file, replaces `find` with `replace` in memory, and reruns `--only <name>` on the copy. No file on disk changes, so it is safe while other work is in progress.
- `ENGINE_MUTATIONS` in `model.ts` break the palette guard in `packages/theme/src/theme/contrast.ts`. For these, `engine.ts` evaluates the theme package from source text in memory, and `--prove` first confirms that an unbroken copy measures exactly as the imported package does.
- `READER_MUTATIONS` in `model.ts` rewrite a copy of `kbd/kbd.ts` to write a class in each shape the reader follows or refuses, and one copy of `tooltip/tooltip.ts`. A case can add a file that exists only for that run. Each runs the whole check. A shape the reader follows must give a `NEW` pair, and one it refuses must give `OUT OF STEP`. Add a case here whenever you teach the reader a shape.
  The case for a `data-[variant=…]:` class rewrites a copy of `bubble/bubble.ts`.
  The cases for a child named by its `data-slot` rewrite a copy of `alert/alert.ts`.
  The cases for a child named by its element add a class to `AlertAction` in that copy. A case can carry `roots`, which stand in for the roots of the fragment named after the file's folder for that run, because no fragment on disk gives the Button in an Alert an `element`. The case is then compared with a run that has the same roots and the unbroken source. A case can also name pairs: each text in `measures` must be in some pair of the broken copy, and no pair may hold a text in `never`, which is a pair the browser never draws. Both are judged against the pairs of the case's own tree only, which are the pairs owned by the fragment named after the file's folder. Another fragment can place the same part where a `never` pair is real: a Button in the header of a code block keeps the `bg-primary` that a Button in the case's Alert must lose. A case that names pairs brings `roots`. `pairsNamed()` in `model.ts` does this, and `model.test.ts` tests it.
- Every run also compares `cascade.ts` with the stylesheet Tailwind builds. For ten real classes it checks that of each two the one `winner()` picks is the more specific, or the later rule in the built stylesheet when they are equal, and it checks six selectors against the specificity the CSS standard states. A difference is `OUT OF STEP`. `cascade.test.ts` holds the unit tests of the same file.
- A mutation counts as caught only if the broken copy gives a `NEW` pair, or an `OUT OF STEP` message, that the unbroken source does not give.
- A mutation with `expect: 'READ'` shows that a form the reader follows adds no pair the browser never draws. It is caught when the copy ends as the unbroken source does, with no new pair below 4.5:1 and no problem, and the check measured more pairs or accepted more system color pairs than before.
- `--prove` fails for a fragment with no mutation, for a `find` that does not occur exactly once, for a file none of the fragment's parts names, and for a break that changes nothing.

The breaks cover: a lowered text opacity, a text token swapped for the accent, a dropped state class, a new part missing from the model, a class that is not a color token, a `noText` entry that excuses nothing, a weakened or narrowed palette guard, a class written in each shape in "What the reader follows", a class behind `in-data-[slot=…]:` that no root places in that slot, and a font size with a line height beside a color with an opacity.

For a disabled state the breaks cover three variants that negate it, each of which must be measured.

For a `data-[variant=…]:` class the break is a host that no longer writes `data-variant`, which makes the check try the classes of every variant.

For a relative color the breaks cover one that keeps every channel, one with `calc()` on two channels, `rgb(from …)`, an origin that is not a color token, a `calc()` that CSS drops, and a function inside `calc()`.

For a child named by its `data-slot` the breaks cover a text color and a background that are measured on the child, a hovered child, a slot no part of the model has, a slot named at any depth with `**:`, which is measured, and one named by a descendant selector, which is not read.

For a child named by its element the breaks cover a background that beats the child's own with no variant and loses to its `hover:`, the same behind `[[data-slot=…]>&]:`, which beats `hover:` and `dark:` and loses to `dark:hover:`, a child on `<a>` that keeps its own background, a text color that goes to the same children, a slot-named child behind `[[data-slot=…]>&]:`, children with no `element`, an element no child has, `**:`, a variant after the element, a selector in brackets, a second class for the same children in another form, a `[[data-slot=…]>&]:` that no root satisfies, and a selector that names another element than the fragment.

For a system color the breaks cover the pair on one element, which is accepted, a theme pair over it, which is measured, each class alone, the two under different variants, a theme text color or a translucent theme background over the pair in one state, another pair of keywords, and the two the other way round.

For `selection:` the breaks cover a text color on its own background, a background under the part's text, a text color with no background, a pair beside a placeholder, which adds no pair below 4.5:1, a variant after `selection:`, and two nested parts that both write it.

For a pseudo-element the breaks cover a hairline that is accepted, a translucent one stretched over the part with `absolute` and `inset-0`, one a negative margin pulls over the text, one that is not one pixel thick, the strip of a calendar day, which is read and adds no pair below 4.5:1, an opaque surface in a color too close to the text, which is a new pair, a surface on a part that is not positioned, one with an opacity, and one with a negative inset.

For a variable the theme does not define the break is the swatch classes of a chart tooltip on a part that holds text.

`check.test.ts` runs the whole check on a copy of `table/table.ts` for the same forms, and for two that `--prove` has no place for: the swatch classes on a part under `noText`, which pass, and each condition of a pseudo-element surface alone.

## What the check assumes and leaves out

Assumed:

- Tailwind v4 semantics. `bg-x/N` is the color at N% alpha. A class with a superset of another's variants wins over it. Among classes with the same variants the later one wins, as `cn()` in `projects/registry/src/lib/utils.ts` (tailwind-merge) has it.
- Layers blend in gamma-encoded sRGB and out-of-gamut colors clip to sRGB, as `contrast.ts` assumes. On 2026-12-06 five pairs were compared with headless Chrome's canvas: each ratio matched within 0.05, the size of 8-bit rounding. A pair within 0.05 of 4.5:1 is marginal either way.
- A relative color is computed by `relativeOklch()` in `color.ts` from the same parsed token. On 2026-12-06 the four tints of the tinted Bubble were compared with headless Chromium's canvas for neutral/green, zinc/violet and stone/base, twelve colors in all. Each sRGB channel matched within 0.51 of 255, the size of 8-bit rounding, and one of them clips at the sRGB gamut edge.
- Between a `*:[element]:` class of the parent and the child's own classes, the winner is the one `cascade.ts` reads from Tailwind's compiled CSS. On 2026-12-07 headless Chromium drew a `<button>` with the classes of the default, outline, ghost and destructive Button inside a parent with `*:[button]:bg-background`, and inside one with `[[data-slot=code-block]>&]:*:[button]:bg-background`, in light and dark, hovered or not, expanded or not. In all 64 states its computed background was the one `cascade.ts` picks. The comparison can fail: with the parent's class taken as the winner everywhere, 29 of the 64 states differed.
- The check's color math in `color.ts` is separate from `contrast.ts`. Every run compares the two on all `CONTRAST_PAIRS` and fails as `OUT OF STEP` if they disagree.
- A root part sits in the containers its fragment lists in `on`: the page, a card, or a popover, dialog or menu. Buttons are also measured inside `CardFooter` and `DialogFooter`.
- A surface on `::before` or `::after` lies inside the part and between the part's own background and the parts inside it. The check reads `absolute` in a positioned part and no negative inset, and does not compare a size such as `w-4` with the size of the part. A part inside that draws its own opaque background is measured on that background and not on the pseudo-element.
- Everything is held to 4.5:1, including the checkbox mark and the dialog close icon, which WCAG holds to 3:1 only. The number is `AA` in `check.ts`. It is not the engine's `MIN_TEXT_CONTRAST`, which is code under test.

Left out:

- Disabled states. WCAG exempts them, so classes behind a variant that holds only while the part is disabled, such as `disabled:` or `group-data-disabled/field:`, never apply in the check. A variant that negates the condition holds while the part is enabled and is measured: `not-disabled:`, `not-has-[:disabled]:`, `[&:not(:disabled)]:` and `aria-[disabled=false]:`.
- Non-text contrast: borders, focus rings, the parts listed in `noText`, and the icon classes that `--pairs` lists as `icon, not measured`.
- The `before:` and `after:` hairlines that `--pairs` lists as `line beside the text, not measured`. They are lines, held to 3:1 by WCAG and not checked here.
- A background from a variable the theme does not define, on a part under `noText`. No text lies on it, and its contrast with what is around it is non-text contrast.
- `text-[CanvasText]` on `bg-[Canvas]`, which `--pairs` lists as `system colors, the browser picks both, not measured`. The browser picks the two as a readable pair, and forced colors or a user's own colors can change both.
- Custom colors: the `primary` picker on `/create`, `ThemeOverrides`, and any `class` an app passes to a part.
- Parts placed on other surfaces, such as a `bg-muted` box or a sidebar. The containers are `PAGE`, `CARD` and `POPOVER` in `model.ts`. A component that brings its own surface, such as a sidebar, declares a `Container` in its own fragment.
- Nesting no fragment lists. A part is measured only where some fragment's `roots` place it. The one nesting the check asks for is the part an `in-data-[slot=…]:` color class needs above it.
- The `in-data-[slot=…]:` check in a run with `--only`. It needs every fragment's roots, so only the plain check reports a class that no root turns on.
- Colors in the middle of a transition.
- The docs app and `typeset.css`.

## Findings fixed

The first run on 2026-12-06 found four causes. Three were fixed the same day. The user chose to keep the fourth as it is in shadcn/ui, so its pairs stay under `findings/` as a known defect and the check ends in `UNCHANGED`.

| Cause                                                                                                               | Worst ratio | Fix                                                                                                                                                                                       |
| ------------------------------------------------------------------------------------------------------------------- | ----------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Text in `--primary`: Button and Badge `variant="link"`, a hovered link in `FieldDescription`                        | 1.54:1      | The link variants mix `--primary` with `--foreground` at 50%. The description link turns `text-foreground` on hover.                                                                      |
| `dark:hover:bg-destructive/30` under the destructive Button's label                                                 | 4.18:1      | `/25`                                                                                                                                                                                     |
| The checked choice-card tint (`has-data-checked:bg-primary/5`) under `text-destructive` and `text-muted-foreground` | 4.31:1      | Inside a checked card those texts mix 20% of `--foreground` in.                                                                                                                           |
| `hover:bg-primary/80` under `text-primary-foreground`: default Button, linked default Badge                         | 2.98:1      | Open, kept on purpose to match shadcn/ui. No opacity is safe, because solid `--primary` already sits at 4.52:1 in some palettes. Do not change or remove this hover unless the user asks. |

The run of the other seven styles on 2026-12-13 found the ten fixes of nova missing in each of them, and causes that nova does not have. Open findings went from 750 to 242 in vega and lyra, 780 to 230 in maia, 762 to 230 in mira, 729 to 228 in sera, and 1014 to 199 in luma and rhea. What is left in each is of the cause the project keeps and of parts that nova records too.

| Cause                                                                                                            | Styles                       | Worst ratio | Fix, as a `look` patch                                                         |
| ---------------------------------------------------------------------------------------------------------------- | ---------------------------- | ----------- | ------------------------------------------------------------------------------ |
| The ten fixes of nova: destructive and link text of Badge, Bubble, Button and the menu items                     | All seven, Badge not in sera | 1.54:1      | The styles were added to the ten patches of nova                               |
| The field fill `bg-input/50` under muted text                                                                    | luma, rhea                   | 4.39:1      | `bg-input/30`, and `/20` for `SidebarInput`                                    |
| The hover `bg-input/40` of a choice card of Field and of a Questionnaire choice                                  | maia, mira, luma, rhea       | 4.34:1      | `/20` and `/25`                                                                |
| The checked tint of a Questionnaire choice under its description                                                 | maia, mira, luma, sera, rhea | 4.00:1      | The description of a checked choice mixes 20% of `--foreground` in             |
| A Kbd in an InputGroupAddon, on `bg-muted-foreground/10` and on its own `bg-input`                               | maia, mira, luma, sera, rhea | 3.39:1      | The Kbd mixes 20% of `--foreground` in                                         |
| The hover tint of the buttons in `CodeBlockActions`, which replaces the hover background of every Button variant | luma, rhea                   | 1.08:1      | A hovered button there takes `text-foreground`                                 |
| The tint of the destructive CodeBlock, and `bg-foreground/5` on a highlighted line over `bg-muted`               | luma, rhea                   | 4.05:1      | The destructive text, the line numbers and the markers mix 20% of `--foreground` in |
| The fill `bg-input/30` of the outline Button under text it inherits                                              | maia                         | 4.38:1      | `bg-input/10`                                                                  |
| `[a]:hover:text-destructive/70` of the destructive Badge                                                         | sera                         | 3.50:1      | The hovered text mixes 20% of `--foreground` in                                |

## Coverage record and sync point

| The check's part                                                       | Describes                                                                           | In                                                                                                                                   |
| ---------------------------------------------------------------------- | ----------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------ |
| `colorClasses()`, `paintOf()` in `source.ts`                           | Tailwind color utilities and variants                                               | every class string in `projects/registry/src/ui/*/*.ts` except `*.spec.ts`                                                           |
| `alternatives()`, `readComponentFile()` in `source.ts`                 | How a class member builds its string                                                | the same files: exported classes, their members, top-level consts, `cva` calls, and the project files they import a const from       |
| `colorLiterals()` in `source.ts`                                       | Where a color class can be written at all                                           | every string literal in the same files and in the files outside `ui/` they import from                                               |
| `atomOf()` in `check.ts`, `slot` in `model/<name>.ts`                  | Which variants the parts above decide                                               | Tailwind's `group-*/name` and `in-data-[slot=…]`; the `data-slot` a host or a ui-sdk primitive sets                                  |
| `relativePaint()` in `source.ts`, `relativeOklch()` in `color.ts`      | `oklch(from var(--token) L C H)`                                                    | CSS Color 5 relative color syntax, as the browser computes it                                                                        |
| `childSelectors()` in `check.ts`, `hostAxes()` in `source.ts`          | Which classes a parent writes for a child, and which `data-*` a cva variant decides | Tailwind's `*:`, `[&>…]:` and `[element]:` variants; each part's `host` bindings                                                     |
| `element` in `model/<name>.ts`, `elementOf()` in `check.ts`            | Which element a child part is rendered on                                           | the decorator `selector` of the part, and the templates that use it                                                                  |
| `winner()`, `declared()`, `specificity()` in `cascade.ts`              | Which class wins on an element that a `*:[element]:` class of the parent reaches    | the CSS Tailwind compiles for each class with `projects/registry/src/styles/*.css`; Selectors Level 4 (compared on every run)        |
| `SYSTEM_COLORS` in `source.ts`, the system color rule in `measure()` in `check.ts` | Which system color pair is accepted unmeasured                                      | CSS Color 4 system colors; `bg-[Canvas] text-[CanvasText]` in `native-select`                                                         |
| `selecting`, `neverSelected()` in `check.ts`                           | What the browser paints on selected text                                            | Tailwind's `selection:` variant, which reaches the part and everything inside it; CSS `::selection` and `::placeholder`              |
| `besideText()` in `check.ts`                                           | Whether a background on `::before` or `::after` is a line beside the text           | Tailwind's `before:` and `after:` utilities on a flex container                                                                      |
| `surfaceOfPart()`, `pseudoFill()` in `check.ts`                        | Whether a background on `::before` or `::after` is an opaque surface inside the part | Tailwind's `before:` and `after:` utilities on a positioned part; the day cell of shadcn's calendar                                   |
| `VARIABLE` in `source.ts`, the `unknown` paint in `walk()` in `check.ts` | A background from a CSS variable the theme does not define                          | Tailwind's `bg-(--x)` and `bg-[var(--x)]`; `COLOR_TOKENS` in `compile.ts`; the tooltip swatch of shadcn's chart                       |
| `roots`, `noText`, `templateNoText`, `impossible` in `model/<name>.ts` | Which part holds text and sits in which                                             | the templates in `projects/registry/src/ui/<name>/` and `projects/docs/src/app/examples/<name>-demo.ts`                              |
| `PAGE`, `CARD`, `POPOVER` in `model.ts`                                | The surface and inherited text of a container                                       | the `body` rule in `themeToCss()` in `packages/theme/src/theme/compile.ts`; `Card`, `PopoverContent`, `DialogContent`, `MenuContent` |
| `winners()` in `check.ts`                                              | The cascade between classes on one element                                          | Tailwind v4 variant order; `cn()` in `projects/registry/src/lib/utils.ts`                                                            |
| `themes()` in `check.ts`                                               | The compiled colors                                                                 | `compileTheme()` in `compile.ts`, `guardContrast()` in `contrast.ts`, `PALETTES`, `BASE_COLORS`, `ACCENTS`, all called as real code  |
| `color.ts`                                                             | Compositing and WCAG luminance                                                      | `contrast.ts` (compared on every run) and the browser                                                                                |
| `loadEngine()` in `engine.ts`                                          | The theme package, evaluated from source text for `--prove`                         | `packages/theme/src/**/*.ts` (compared with the imported package on every `--prove`)                                                 |

**Sync point.** There is one per fragment, and no hash or commit in this file.

- `confirmed` in `model/<name>.ts` holds the fingerprint and the checked-out commit from the last time someone read that fragment against the source. The fingerprint is a hash of every source file the fragment's parts name, every file their classes read a const or `cva` from, and every non-spec `.ts` file in `projects/registry/styles/ui-sdk-nova/ui/<name>/`, the copy the check reads. A change to the rule of a name in the style file changes the copy, so it lists the fragment too.
- `ENGINE_CONFIRMED` in `model.ts` does the same for the files in `ENGINE_FILES`.
- Every run recomputes the fingerprints and lists the ones that differ under `SOURCES CHANGED`.

When a fragment is listed there, the class strings and palettes are still read fresh, so what needs a look is the hand-written part. Run `git diff <confirmed.commit> -- projects/registry/src/ui/<name>/`, read `roots` against the changed templates, and confirm each part still sits where the fragment says and each mutation still breaks a real class string. Move `confirmed` forward only after that, and only when `--only <name>` ends in `PASS` or `UNCHANGED` and `--prove --only <name>` prints `PROVED`. A fragment can be listed because a file it borrows changed, such as `button/button.ts` for `model/card.ts`. Use `/pstack:maintain-formal-verification-skill` for a full re-sync.
