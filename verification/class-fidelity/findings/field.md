# field: class differences from shadcn field

Written by `pnpm exec tsx verification/class-fidelity/check.ts --write-findings` on the commit that added K6. The live list is `pnpm exec tsx verification/class-fidelity/check.ts --only field`.

5 tokens only shadcn writes and 7 tokens only t0 writes, in 2 parts and variant values. shadcn's tokens are shown after the house table of `verification/class-fidelity/house.ts`.

For each line: make t0 write shadcn's token, or record why not as a row of `classDifferences` in `projects/registry/src/ui/field/field.meta.json`. Then delete the lines you fixed from `verification/class-fidelity/recorded.ts`.

## FieldLabel

- Only t0: `font-medium` `group-data-invalid/field:has-data-checked:text-[color:color-mix(in_oklab,var(--destructive),var(--foreground)_20%)]` `items-center` `peer-disabled:cursor-not-allowed` `peer-disabled:opacity-50` `select-none` `text-sm`

## FieldError

- Only shadcn: `flex` `flex-col` `gap-1` `list-disc` `ml-4`
