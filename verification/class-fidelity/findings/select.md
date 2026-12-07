# select: class differences from shadcn select

Written by `pnpm exec tsx verification/class-fidelity/check.ts --write-findings` on the commit that added K6. The live list is `pnpm exec tsx verification/class-fidelity/check.ts --only select`.

1 tokens only shadcn writes and 10 tokens only t0 writes, in 3 parts and variant values. shadcn's tokens are shown after the house table of `verification/class-fidelity/house.ts`.

For each line: make t0 write shadcn's token, or record why not as a row of `classDifferences` in `projects/registry/src/ui/select/select.meta.json`. Then delete the lines you fixed from `verification/class-fidelity/recorded.ts`.

## SelectTrigger

- Only t0: `duration-motion-effects` `ease-motion-effects`

## SelectContent

- Only shadcn: `data-[align-trigger=true]:animate-none`
- Only t0: `border-0` `data-[align-trigger=true]:[--motion-duration:0s]` `data-[align-trigger=true]:[--motion-exit-duration:0s]` `p-0`

## SelectGroupLabel (no shadcn part of this name)

- Only t0: `px-1.5` `py-1` `text-muted-foreground` `text-xs`

## Not compared

shadcn parts with classes and no local stand-in: `SelectLabel`.
