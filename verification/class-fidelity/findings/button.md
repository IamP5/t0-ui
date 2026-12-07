# button: class differences from shadcn button

Written by `pnpm exec tsx verification/class-fidelity/check.ts --write-findings` on the commit that added K6. The live list is `pnpm exec tsx verification/class-fidelity/check.ts --only button`.

0 tokens only shadcn writes and 3 tokens only t0 writes, in 1 parts and variant values. shadcn's tokens are shown after the house table of `verification/class-fidelity/house.ts`.

For each line: make t0 write shadcn's token, or record why not as a row of `classDifferences` in `projects/registry/src/ui/button/button.meta.json`. Then delete the lines you fixed from `verification/class-fidelity/recorded.ts`.

## buttonVariants base

- Only t0: `data-pending:**:data-[show=idle]:hidden` `data-pending:cursor-progress` `not-data-pending:**:data-[show=pending]:hidden`
