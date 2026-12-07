# table: class differences from shadcn table

Written by `pnpm exec tsx verification/class-fidelity/check.ts --write-findings` on the commit that added K6. The live list is `pnpm exec tsx verification/class-fidelity/check.ts --only table`.

3 tokens only shadcn writes and 3 tokens only t0 writes, in 2 parts and variant values. shadcn's tokens are shown after the house table of `verification/class-fidelity/house.ts`.

For each line: make t0 write shadcn's token, or record why not as a row of `classDifferences` in `projects/registry/src/ui/table/table.meta.json`. Then delete the lines you fixed from `verification/class-fidelity/recorded.ts`.

## TableContainer (no shadcn part of this name)

- Only t0: `overflow-x-auto` `relative` `w-full`

## Table

- Only shadcn: `overflow-x-auto` `relative` `w-full`
