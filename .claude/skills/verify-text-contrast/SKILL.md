---
name: verify-text-contrast
description: Checks that every text color a t0-ui registry component draws reaches WCAG AA 4.5:1 on the surface under it, for all 126 built-in palettes in light and dark. Use after any change to a `text-*` or `bg-*` class in projects/registry/src/ui, after adding a component or part there, after a change to the theme engine or palettes in packages/theme/src/theme, and when asked whether a color pair is readable.
---

# Verify text contrast

**Property.** For each of the 126 built-in palettes (7 base colors × 18 accents), in light and in dark mode, every text color a registry component sets or inherits has a contrast ratio of 4.5:1 or more against the surface the component draws under it, in every state the component's classes describe.

**Harm when it breaks.** People cannot read the text, and the README's promise of 4.5:1 for every built-in palette is false for that component.

The check is exhaustive over a finite space: every palette, mode, cva variant, combination of state variants, and container. It is not a model checker or a proof, because nothing here depends on the order of events (ui-sdk owns behavior) and no verifier runs on these TypeScript sources. It runs the real `compileTheme()` and reads the real class strings.

## Does my change need it

Run it when the change touches any of these.

| Area | Files | What matters in them |
| --- | --- | --- |
| Component classes | `projects/registry/src/ui/<name>/<name>.ts` | Any `text-*` or `bg-*` class, a new exported class, a new `cva` variant, a new class-string const |
| Theme engine | `packages/theme/src/theme/contrast.ts` | `CONTRAST_PAIRS`, `MIN_TEXT_CONTRAST`, `guardContrast()`, `ensureContrast()` |
| Theme compile | `packages/theme/src/theme/compile.ts` | `compileTheme()`, `COLOR_TOKENS`, the `body` rule in `themeToCss()` |
| Palettes | `packages/theme/src/theme/palette-data.ts`, `preset.ts` | `PALETTES`, `BASE_COLORS`, `ACCENTS` |

Spec files, the docs app, motion and typeset do not affect it.

## Run it

```bash
pnpm exec tsx verification/text-contrast/check.ts
```

It takes about two seconds. Tool versions come from `pnpm-lock.yaml` (`tsx`, `typescript`), so `pnpm install --frozen-lockfile` reproduces them.

To list every pair the check measures, lowest ratio first:

```bash
pnpm exec tsx verification/text-contrast/check.ts --pairs
```

## Read the result

The last line and the exit code say which case you are in.

| Last line | Exit | Meaning |
| --- | --- | --- |
| `PASS: every pair reaches 4.5:1.` | 0 | Nothing is below 4.5:1. |
| `UNCHANGED: nothing below 4.5:1 beyond the N open findings.` | 0 | Your change added no failing pair. The `OPEN` block lists pairs that already fail and are recorded in `verification/text-contrast/findings.json`. They are real, known defects, not noise. |
| `FAIL: the pairs below 4.5:1 differ from findings.json.` | 1 | See the `NEW`, `CHANGED` and `GONE` blocks. |
| `OUT OF STEP: the check does not describe the code` | 2 | The check lost track of the sources. No contrast result is valid until this is fixed. |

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

## Real bug or modeling error

**`OUT OF STEP` is never a product bug.** The message says what to do. The usual cases:

- A new part sets a color: add it to `ROOTS` in `verification/text-contrast/model.ts`, inside the part it is used in, or to `NO_TEXT` if it never has text on or in it.
- A template in a decorator sets a color: move the classes to a class member so the check can read them, or add the class to `TEMPLATE_NO_TEXT` if the element holds no text.
- `cannot follow how … builds its classes`: the member uses a shape `alternatives()` in `verification/text-contrast/source.ts` does not know. It knows string literals, `cn(...)`, `computed(() => ...)`, block bodies with `return`, `a && b`, `a ? b : c`, top-level string consts and `cva` calls. Teach it the new shape.
- `cannot tell whether … sets a color`: a `text-*` or `bg-*` utility that is neither a color token nor on the non-color lists at the top of `source.ts`. Add it to the right list, or teach `paintOf()` the color.

**`NEW` is a real bug unless one of these holds.** Check them in order.

1. The states cannot hold together. The check tries every combination of the variants on a part and its parents. When two active classes have variants that are not nested, such as `hover:` and `aria-expanded:`, it checks both as the winner. If the reported pair needs states that never coincide, add the combination to `IMPOSSIBLE` in `model.ts` with a comment that says why.
2. The text is not on that surface. `ROOTS` in `model.ts` says which part sits inside which. Compare it with the component's template and its demo in `projects/docs/src/app/examples/<name>-demo.ts`. If the nesting is wrong, fix `ROOTS`.
3. It is not text. Icons and other graphics need 3:1, not 4.5:1. Classes that target `svg` or a `data-slot` containing `icon` are skipped already. A part that only ever holds an icon can go in `NO_TEXT` with the reason.

If none holds, it is real. Tell the user, with the finding in words as above. Do not lower `AA` in `check.ts`, do not add the pair to `IMPOSSIBLE`, and do not run `--record` to make the failure go away. Fix the component or the palette guard only if the user asked you to change product code.

**`CHANGED` and `GONE`** mean a recorded finding moved. After a fix this is the goal: confirm that every `GONE` entry is one you meant to fix and that `CHANGED` entries got better, not worse, then record the new list.

## When the change is intended

- **You fixed a finding.** Run the check, confirm the list only shrank, then run `pnpm exec tsx verification/text-contrast/check.ts --record` and commit `findings.json` with the fix.
- **The user accepts a new failing pair as a known defect.** Only then run `--record`. Say in your reply which pairs you recorded.
- **You added a component or part.** Add it to `ROOTS`. A part that an app can place anywhere takes `on: ANYWHERE`. A part that lives inside another goes in that part's `children`.
- **You added a palette, base color or accent.** Nothing to update. The check reads `BASE_COLORS`, `ACCENTS` and `PALETTES` on every run.
- **You changed `CONTRAST_PAIRS` or the guard.** Nothing to update. The check measures what the components draw, whatever the guard does.

After any of these, update the sync point at the end of this file.

## What the check assumes and leaves out

Assumed:

- Tailwind v4 semantics. `bg-x/N` is the color at N% alpha. A class with a superset of another's variants wins over it. Among classes with the same variants the later one wins, as `cn()` in `projects/registry/src/lib/utils.ts` (tailwind-merge) has it.
- Layers blend in gamma-encoded sRGB and out-of-gamut colors clip to sRGB, as `contrast.ts` assumes. On 2026-12-06 five pairs were compared with headless Chrome's canvas: each ratio matched within 0.05, the size of 8-bit rounding. A pair within 0.05 of 4.5:1 is marginal either way.
- The check's color math in `verification/text-contrast/color.ts` is separate from `contrast.ts`. Every run compares the two on all `CONTRAST_PAIRS` and fails as `OUT OF STEP` if they disagree.
- A root part sits on the page, in a card, or in a popover, dialog or menu. Buttons are also measured inside `CardFooter` and `DialogFooter`.
- Everything is held to 4.5:1, including the checkbox mark and the dialog close icon, which WCAG holds to 3:1 only. The number is `AA` in `check.ts`. It is not the engine's `MIN_TEXT_CONTRAST`, which is code under test.

Left out:

- Disabled states. WCAG exempts them, so classes behind a `disabled` variant never apply in the check.
- Non-text contrast: borders, focus rings, the switch track and thumb, the two icon classes that `--pairs` lists as `icon, not measured`.
- Custom colors: the `primary` picker on `/create`, `ThemeOverrides`, and any `class` an app passes to a part.
- Parts placed on other surfaces, such as a `bg-muted` box or a sidebar. No registry component uses the sidebar or chart tokens.
- Colors in the middle of a transition.
- The docs app and `typeset.css`.

## Breaks it has caught

Each of these was applied to the real code on 2026-12-06, caught, and reverted.

| Scratch change | Result |
| --- | --- |
| `MIN_TEXT_CONTRAST` 4.5 → 3 in `contrast.ts` | `NEW`: 46 pairs, such as `text-muted-foreground` on `bg-muted` at 3.86:1 |
| The three `muted-foreground` pairs removed from `CONTRAST_PAIRS` | `NEW`: 26 pairs |
| `text-muted-foreground` → `text-muted-foreground/80` on `CardDescription` | `NEW`: 3.32:1 on `bg-card` in all 126 palettes |
| `text-foreground/60` → `/50` on `TabsTab` | `NEW`: 3.59:1 on `bg-muted` |
| `group-data-highlighted/menu-item:text-accent-foreground` removed from `MenuShortcut` | `NEW`: 4.11:1 on a highlighted destructive item |
| A new class `CardEyebrow` with `text-primary`, not in the model | `OUT OF STEP` |
| `text-primary` → `text-brand` on a Badge variant | `OUT OF STEP`: cannot tell whether it sets a color |

## Findings fixed

The first run on 2026-12-06 recorded 60 pairs with four causes. Three were fixed the same day. The user chose to keep the fourth as it is in shadcn/ui, so its 16 pairs stay in `findings.json` as a known defect and the check ends in `UNCHANGED`.

| Cause | Worst ratio | Fix |
| --- | --- | --- |
| Text in `--primary`: Button and Badge `variant="link"`, a hovered link in `FieldDescription` | 1.54:1 | The link variants mix `--primary` with `--foreground` at 50%. The description link turns `text-foreground` on hover. |
| `dark:hover:bg-destructive/30` under the destructive Button's label | 4.18:1 | `/25` |
| The checked choice-card tint (`has-data-checked:bg-primary/5`) under `text-destructive` and `text-muted-foreground` | 4.31:1 | Inside a checked card those texts mix 20% of `--foreground` in. |
| `hover:bg-primary/80` under `text-primary-foreground`: default Button, linked default Badge | 2.98:1 | Open, kept on purpose to match shadcn/ui. No opacity is safe, because solid `--primary` already sits at 4.52:1 in some palettes. Do not change or remove this hover unless the user asks. |

## Coverage record and sync point

| The check's part | Describes | In |
| --- | --- | --- |
| `colorClasses()`, `paintOf()` in `source.ts` | Tailwind color utilities and variants | every class string in `projects/registry/src/ui/*/*.ts` except specs |
| `alternatives()`, `readComponentFile()` in `source.ts` | How a class member builds its string | the same 16 files: exported classes, their members, top-level consts, `cva` calls |
| `ROOTS`, `NO_TEXT`, `TEMPLATE_NO_TEXT` in `model.ts` | Which part holds text and sits in which | component templates and `projects/docs/src/app/examples/*-demo.ts` |
| `PAGE`, `CARD`, `POPOVER` in `model.ts` | The surface and inherited text of a container | the `body` rule in `themeToCss()` in `packages/theme/src/theme/compile.ts`; `Card`, `PopoverContent`, `DialogContent`, `MenuContent` |
| `winners()` in `check.ts` | The cascade between classes on one element | Tailwind v4 variant order; `cn()` in `projects/registry/src/lib/utils.ts` |
| `themes()` in `check.ts` | The compiled colors | `compileTheme()` in `compile.ts`, `guardContrast()` in `contrast.ts`, `PALETTES`, `BASE_COLORS`, `ACCENTS`, all called as real code |
| `color.ts` | Compositing and WCAG luminance | `contrast.ts` (compared on every run) and the browser |

**Sync point.** Last confirmed on 2026-12-06. The repository had no commits on that day, so there is no commit to name. The check prints `Covered sources fingerprint:` on every run, a hash of the 16 component files, `compile.ts`, `contrast.ts`, `palette-data.ts`, `preset.ts` and `lib/utils.ts`.

- Fingerprint at last confirmation: `3f988aa77725`
- Commit at last confirmation: none yet

If the fingerprint the check prints differs from this one, covered code changed since the check was last confirmed. The class strings and palettes are re-read on every run, so what needs a look is the hand-written part: read `ROOTS` in `model.ts` against the changed components and confirm each part still sits where the model says. Move the fingerprint here forward, and write the commit hash once the repository has commits, only after you have done that and the check ends in `PASS` or `UNCHANGED`. Use `/pstack:maintain-formal-verification-skill` for a full re-sync.
