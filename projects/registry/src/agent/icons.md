# Icons

Read this before you port a shadcn file that calls `IconPlaceholder`, or draw any icon in a registry file.

`IconPlaceholder` is not ported. It exists so shadcn's create page can swap icon libraries. t0-ui draws lucide only. Each file imports the icon classes it draws from `@lucide/angular`, one class per icon. There is no shared icon file and no icon registry item. The registry build reads the import and adds `@lucide/angular` to the item's `dependencies`.

## The pattern

Take the `lucide="…"` value of the `IconPlaceholder` call, look it up in `projects/registry/icon-map.json`, and use that row's `import` and `template`. Drop the `tabler`, `hugeicons`, `phosphor` and `remixicon` props.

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
- Use the `import` name in the map, not the name you would guess. 30 of the 210 rows were renamed by lucide: `Loader2Icon` is `LucideLoaderCircle`, `MoreHorizontalIcon` is `LucideEllipsis`, `CircleAlertIcon` is `LucideCircleExclamationPoint`. Those rows carry `renamedFrom`. The old class names still resolve as deprecated aliases, so a guess compiles and hides the drift.

For an icon picked at run time, import `LucideDynamicIcon` and pass the class, not a string: `<svg [lucideIcon]="item.icon" />` with `icon: LucideCopy` in the data. The one such call in the base is `blocks/preview/cards/icon-preview-grid.tsx`.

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
3. Use it. Do not edit `icon-map.json`. It is generated, and `projects/registry/src/lib/icons.spec.ts` checks every row against the installed package. Name the icon in your report so the map can be regenerated.

If lucide has no such glyph (a brand logo, a custom mark), write the inline `<svg viewBox="…" fill="none" stroke="currentColor" aria-hidden="true">` in the template and say so in your report.

## Cost

Measured on `pnpm build` of the docs app, all JS files summed, `@lucide/angular` 1.88.0: the first icon adds 10.7 kB raw and 2.3 kB gzip, which is the shared base class and one template. Each further distinct icon adds about 3.2 kB raw and 0.1 to 0.15 kB gzip, because every icon class compiles its own copy of the same template. Drawing one icon twice costs nothing more. Only imported icons reach the bundle.
