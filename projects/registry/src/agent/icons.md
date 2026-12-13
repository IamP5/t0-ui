# Icons

Read this before you port a shadcn file that calls `IconPlaceholder`, or draw any icon in a registry file.

`IconPlaceholder` is not ported. It exists so shadcn's create page can swap icon libraries, and so its CLI can write a file with the icons of the app's library. A file of t0-ui is written with Lucide. It imports the icon classes it draws from `@lucide/angular`, one class per icon, and the registry build reads the import and adds `@lucide/angular` to the item's `dependencies`. The other four libraries of shadcn, Tabler, Hugeicons, Phosphor and Remix Icon, are written from that file by a script: see [The five libraries](#the-five-libraries). So you write Lucide and nothing else.

## The pattern

Take the `lucide="…"` value of the `IconPlaceholder` call, look it up under `icons` in `projects/registry/icon-map.json`, and use that row's `import` and `template`. Drop the `tabler`, `hugeicons`, `phosphor` and `remixicon` props: the map holds them under `uses`.

```tsx
// shadcn
<IconPlaceholder lucide="ChevronDownIcon" tabler="IconChevronDown" …
  data-slot="accordion-trigger-icon"
  className="pointer-events-none shrink-0 group-aria-expanded/accordion-trigger:hidden" />
```

```ts
// t0-ui
import { LucideChevronDown } from '@lucide/angular';

@Component({
  selector: 'button[t0AccordionTrigger]',
  imports: [LucideChevronDown],
  template: `
    <ng-content />
    <svg lucideChevronDown data-slot="accordion-trigger-icon" class="pointer-events-none shrink-0 group-aria-expanded/accordion-trigger:hidden" />
  `,
})
```

- The icon is an attribute on an `<svg>` element that you write. `<lucide-chevron-down>` and `<lucide-icon name="…">` do not exist in this package.
- List every icon class in the component's `imports`. A missing one fails the build with `Can't bind to` or draws an empty `<svg>`.
- Import from `@lucide/angular` only, by name. Never `import * as`, never `lucide-angular` (the old package), never `provideLucideIcons` with string names. Each of those pulls in icons the file does not draw.
- A part that already has a template keeps it and gains the `<svg>`. A part that was a directive with no template becomes a `@Component` with `<ng-content />` and the `<svg>`, as `AccordionTrigger` is today.
- A structural directive goes on the same element: `<svg *uiMenuItemIndicator lucideCheck />`.
- Write the `<svg>` self-closed, with no template reference (`#icon`) on it, in a template that has no `${…}`. The script that writes the other libraries stops on each of the three.
- Use the `import` name in the map, not the name you would guess. 30 of the 210 rows were renamed by lucide: `Loader2Icon` is `LucideLoaderCircle`, `MoreHorizontalIcon` is `LucideEllipsis`, `CircleAlertIcon` is `LucideCircleExclamationPoint`. Those rows carry `renamedFrom`. The old class names still resolve as deprecated aliases, so a guess compiles and hides the drift.

For an icon picked at run time, import `LucideDynamicIcon` and pass the class, not a string: `<svg [lucideIcon]="item.icon" />` with `icon: LucideCopy` in the data. The one such call in the base is `blocks/preview/cards/icon-preview-grid.tsx`.

## The five libraries

`projects/registry/icon-map.json` holds, under `uses`, each file of `ui`, `blocks`, `examples` and `components` that draws a Lucide icon, and for each Lucide class of the file the name of the icon in shadcn's five libraries, read from the `IconPlaceholder` of shadcn's file:

```json
"ui/select/select.ts": {
  "from": "ui/select.tsx",
  "icons": {
    "LucideChevronDown": { "lucide": "ChevronDownIcon", "tabler": "IconSelector", "hugeicons": "UnfoldMoreIcon", "phosphor": "CaretDownIcon", "remixicon": "RiArrowDownSLine" }
  }
}
```

`scripts/icon-transform.ts` writes a file in another library from those names. Two things read it:

- `pnpm registry:build` builds every style once more for each of the four libraries, into `r/styles/ui-sdk-<style>/<library>/`. A file there imports each icon from the package of its library and draws it with `Icon` of `projects/registry/src/lib/icon.ts`: `<svg [t0Icon]="IconSelector" class="…" />`. The item depends on that package and on the `icon` item, not on `@lucide/angular`.
- The preview of `/create` draws both icons of each use, and shows the one of the chosen library: `scripts/create-preview.ts`.

`lib/icon.ts` gives the `<svg>` what the React component of the icon's library gives it, so the classes shadcn writes size and color it as they do there. The packages are the ones with plain data: `@tabler/icons`, `@hugeicons/core-free-icons`, `@phosphor-icons/core` and `remixicon`. No file of `src` imports them. Only the script does.

A file shadcn does not have gets its names from a fragment, `projects/registry/icon-additions/<folder>.json`, and needs no clone: write it as the `README.md` of that folder says and run `pnpm exec tsx scripts/gen-icon-additions.ts`. The rest of this section is for a file that is a port of shadcn's.

After you add, remove or change an icon in a file under those four folders, run the generator. It is one of the manual ones, because it reads a clone of shadcn-ui/ui:

```bash
pnpm exec tsx scripts/gen-icon-map.ts <path to apps/v4> .
```

- It stops on an icon that shadcn's file gives no names for, and prints the file and the icon. If shadcn draws that icon in another file, name that file in `BORROWED` of the script, with the reason, as the checkbox's minus is taken from `ui/input-otp.tsx`. If shadcn draws it nowhere, a port does not draw it: use an icon shadcn's file has.
- It stops on a name the installed package of a library does not hold.
- A block shadcn does not write on a base (`sidebar-01` to `sidebar-16`, `login-02`, `login-03`, `login-05`, `signup-02`, `signup-03`, `signup-05`) imports `lucide-react` in shadcn's file itself. Those files are listed under `lucideOnly` and draw Lucide in every library, as they do in a shadcn app.
- `projects/registry/src/lib/icons.spec.ts` fails when a file draws a Lucide icon that `uses` has no five names for, and `scripts/icon-transform.test.ts` writes every file in every library.

## Size and color

Write shadcn's `className` as `class` on the `<svg>`, unchanged. The component appends it to its own classes, so the element renders `class="lucide lucide-chevron-down size-4 …"`. `[class]="classes()"` works too.

- **Size.** Every icon carries `width="24" height="24"`, so it draws at 24px until a class sizes it. Size it with `size-4` on the icon, or leave the class off where the parent sizes its icons, as shadcn does with `[&_svg:not([class*='size-'])]:size-4`. That parent selector still matches, because `lucide lucide-…` holds no `size-`. Do not use the `size`, `width` or `height` inputs.
- **Color.** The stroke is `currentColor`. Color it with a text class on the icon or its parent: `text-muted-foreground`. Do not use the `color` input.
- **Stroke.** The default width is 2, as in lucide-react. Pass `strokeWidth="3"` only where the React source passes it.
- **Direction.** Keep shadcn's `rtl:rotate-180` or `rtl:-scale-x-100` on the icon.
- `data-slot` and any other attribute stay on the `<svg>` as written.

K2 reads the `class` on the `<svg>` like any other class position.

## Accessible names

Do not write `aria-hidden`. The icon sets `aria-hidden="true"` itself when its element has no `title`, no `role` and no `aria-*` attribute. Every icon in the base is decorative, so this is the case you want.

- **An icon inside a control.** Name the control, not the icon: visible text, or shadcn's `<span class="sr-only">Close</span>` next to the icon, or `aria-label` on the button.
- **An icon that stands alone and carries meaning.** Write `<svg lucideCheck role="img" aria-label="Done" />`. The icon then renders `aria-hidden="false"` and is exposed as an image named "Done". Port this only where the React source names the icon.
- In a K3 contract the icon is `{ selector: 'svg[data-slot="…"]', attributes: { 'aria-hidden': 'true' } }`.

## The inline SVG in today's components

Four of the 16 components already in `src/ui` draw icons, all as hand-written inline SVG with `aria-hidden="true"` and a path copied from lucide:

| File                             | Icon                                             | Lucide class                        |
| -------------------------------- | ------------------------------------------------ | ----------------------------------- |
| `accordion/accordion.ts`         | trigger chevron                                  | `LucideChevronDown`                 |
| `checkbox/checkbox.ts`           | check and indeterminate dash, `stroke-width="3"` | `LucideCheck`, `LucideMinus`        |
| `dialog/dialog.ts`               | close                                            | `LucideX`                           |
| `dropdown-menu/dropdown-menu.ts` | item indicator, submenu chevron                  | `LucideCheck`, `LucideChevronRight` |

If your unit is the parity pass of one of these four, switch its icons to `@lucide/angular` in that pass and drop the hand-written `aria-hidden`. Match what shadcn's file draws: two chevrons in the accordion, not one that rotates. Rerun `pnpm exec tsx scripts/verify.ts <name>` after, because the `<svg>` gains `class="lucide …"`, `width` and `height`. If the component is not yours, leave it. Never add a new hand-written `<svg>` for a glyph lucide has.

## When the icon is not in the map

The map holds 210 names. 90 are the names shadcn's ui-sdk base uses: 72 across `ui/` and `blocks/`, and 18 only in the base's own `examples/`. The other 120 are names that only the docs examples of `apps/v4` import from `lucide-react`, under `examples/aria`, `examples/base` and `examples/radix`. For any other name:

1. Strip `Icon`, add `Lucide`: `FooBarIcon` is `LucideFooBar`.
2. Open `node_modules/@lucide/angular/types/lucide-angular.d.ts` and search for `LucideFooBar`. If the hit is `export declare const LucideFooBar: typeof LucideOther`, the icon was renamed, so use `LucideOther`. The attribute is in the class's `ɵɵComponentDeclaration<LucideOther, "svg[lucideOther]…">` line.
3. Use it. Do not edit `icon-map.json`. It is generated, and `projects/registry/src/lib/icons.spec.ts` checks every row against the installed package. In a port, run the generator as [The five libraries](#the-five-libraries) says, or name the icon in your report so the map can be regenerated. In a file shadcn does not have, name the icon in the fragment of its folder in `projects/registry/icon-additions`.

If lucide has no such glyph (a brand logo, a custom mark), write the inline `<svg viewBox="…" fill="none" stroke="currentColor" aria-hidden="true">` in the template and say so in your report.

## Cost

Measured on `pnpm build` of the docs app, all JS files summed, `@lucide/angular` 1.88.0: the first icon adds 10.7 kB raw and 2.3 kB gzip, which is the shared base class and one template. Each further distinct icon adds about 3.2 kB raw and 0.1 to 0.15 kB gzip, because every icon class compiles its own copy of the same template. Drawing one icon twice costs nothing more. Only imported icons reach the bundle.
