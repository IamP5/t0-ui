# empty: class differences from shadcn empty

Written by `pnpm exec tsx verification/class-fidelity/check.ts --write-findings` on the commit that added K6. The live list is `pnpm exec tsx verification/class-fidelity/check.ts --only empty`.

4 tokens only shadcn writes and 0 tokens only t0 writes, in 1 parts and variant values. shadcn's tokens are shown after the house table of `verification/class-fidelity/house.ts`.

For each line: make t0 write shadcn's token, or record why not as a row of `classDifferences` in `projects/registry/src/ui/empty/empty.meta.json`. Then delete the lines you fixed from `verification/class-fidelity/recorded.ts`.

## emptyMediaVariants variant=icon

- Only shadcn: `flex` `items-center` `justify-center` `shrink-0`
