# button-group: class differences from shadcn button-group

Written by `pnpm exec tsx verification/class-fidelity/check.ts --write-findings` on the commit that added K6. The live list is `pnpm exec tsx verification/class-fidelity/check.ts --only button-group`.

0 tokens only shadcn writes and 6 tokens only t0 writes, in 1 parts and variant values. shadcn's tokens are shown after the house table of `verification/class-fidelity/house.ts`.

For each line: make t0 write shadcn's token, or record why not as a row of `classDifferences` in `projects/registry/src/ui/button-group/button-group.meta.json`. Then delete the lines you fixed from `verification/class-fidelity/recorded.ts`.

## ButtonGroupSeparator

- Only t0: `bg-border` `data-[orientation=horizontal]:h-px` `data-[orientation=horizontal]:w-full` `data-[orientation=vertical]:self-stretch` `data-[orientation=vertical]:w-px` `shrink-0`
