# input-group: class differences from shadcn input-group

Written by `pnpm exec tsx verification/class-fidelity/check.ts --write-findings` on the commit that added K6. The live list is `pnpm exec tsx verification/class-fidelity/check.ts --only input-group`.

0 tokens only shadcn writes and 61 tokens only t0 writes, in 2 parts and variant values. shadcn's tokens are shown after the house table of `verification/class-fidelity/house.ts`.

For each line: make t0 write shadcn's token, or record why not as a row of `classDifferences` in `projects/registry/src/ui/input-group/input-group.meta.json`. Then delete the lines you fixed from `verification/class-fidelity/recorded.ts`.

## InputGroupInput

- Only t0: `aria-invalid:border-destructive` `aria-invalid:ring-3` `aria-invalid:ring-destructive/20` `bg-transparent` `border` `border-input` `dark:aria-invalid:border-destructive/50` `dark:aria-invalid:ring-destructive/40` `dark:bg-input/30` `dark:disabled:bg-input/80` `disabled:bg-input/50` `disabled:cursor-not-allowed` `disabled:opacity-50` `disabled:pointer-events-none` `file:bg-transparent` `file:border-0` `file:font-medium` `file:h-6` `file:inline-flex` `file:text-foreground` `file:text-sm` `focus-visible:border-ring` `focus-visible:ring-3` `focus-visible:ring-ring/50` `h-8` `md:text-sm` `min-w-0` `outline-none` `placeholder:text-muted-foreground` `px-2.5` `py-1` `rounded-lg` `text-base` `w-full`

## InputGroupTextarea

- Only t0: `aria-invalid:border-destructive` `aria-invalid:ring-3` `aria-invalid:ring-destructive/20` `bg-transparent` `border` `border-input` `dark:aria-invalid:border-destructive/50` `dark:aria-invalid:ring-destructive/40` `dark:bg-input/30` `dark:disabled:bg-input/80` `disabled:bg-input/50` `disabled:cursor-not-allowed` `disabled:opacity-50` `field-sizing-content` `flex` `focus-visible:border-ring` `focus-visible:ring-3` `focus-visible:ring-ring/50` `md:text-sm` `min-h-16` `outline-none` `placeholder:text-muted-foreground` `px-2.5` `py-2` `rounded-lg` `text-base` `w-full`
