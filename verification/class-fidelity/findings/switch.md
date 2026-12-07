# switch: class differences from shadcn switch

Written by `pnpm exec tsx verification/class-fidelity/check.ts --write-findings` on the commit that added K6. The live list is `pnpm exec tsx verification/class-fidelity/check.ts --only switch`.

2 tokens only shadcn writes and 0 tokens only t0 writes, in 1 parts and variant values. shadcn's tokens are shown after the house table of `verification/class-fidelity/house.ts`.

For each line: make t0 write shadcn's token, or record why not as a row of `classDifferences` in `projects/registry/src/ui/switch/switch.meta.json`. Then delete the lines you fixed from `verification/class-fidelity/recorded.ts`.

## Switch

- Only shadcn: `group-data-[size=sm]/switch:data-checked:translate-x-[calc(100%-2px)]` `group-data-[size=sm]/switch:data-unchecked:translate-x-0`
