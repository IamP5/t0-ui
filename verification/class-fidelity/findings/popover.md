# popover: class differences from shadcn popover

Written by `pnpm exec tsx verification/class-fidelity/check.ts --write-findings` on the commit that added K6. The live list is `pnpm exec tsx verification/class-fidelity/check.ts --only popover`.

1 tokens only shadcn writes and 17 tokens only t0 writes, in 2 parts and variant values. shadcn's tokens are shown after the house table of `verification/class-fidelity/house.ts`.

For each line: make t0 write shadcn's token, or record why not as a row of `classDifferences` in `projects/registry/src/ui/popover/popover.meta.json`. Then delete the lines you fixed from `verification/class-fidelity/recorded.ts`.

## PopoverContent

- Only shadcn: `origin-(--transform-origin)`

## PopoverArrow (no shadcn part of this name)

- Only t0: `bg-popover` `border-foreground/10` `data-[side=bottom]:-top-[5px]` `data-[side=bottom]:border-l` `data-[side=bottom]:border-t` `data-[side=left]:-right-[5px]` `data-[side=left]:border-r` `data-[side=left]:border-t` `data-[side=right]:-left-[5px]` `data-[side=right]:border-b` `data-[side=right]:border-l` `data-[side=top]:-bottom-[5px]` `data-[side=top]:border-b` `data-[side=top]:border-r` `rotate-45` `rounded-[2px]` `size-2.5`
