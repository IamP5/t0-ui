# native-select: class differences from shadcn native-select

Written by `pnpm exec tsx verification/class-fidelity/check.ts --write-findings` on the commit that added K6. The live list is `pnpm exec tsx verification/class-fidelity/check.ts --only native-select`.

12 tokens only shadcn writes and 12 tokens only t0 writes, in 2 parts and variant values. shadcn's tokens are shown after the house table of `verification/class-fidelity/house.ts`.

For each line: make t0 write shadcn's token, or record why not as a row of `classDifferences` in `projects/registry/src/ui/native-select/native-select.meta.json`. Then delete the lines you fixed from `verification/class-fidelity/recorded.ts`.

## NativeSelectWrapper (no shadcn part of this name)

- Only t0: `-translate-y-1/2` `absolute` `group/native-select` `has-[select:disabled]:opacity-50` `pointer-events-none` `relative` `right-2.5` `select-none` `size-4` `text-muted-foreground` `top-1/2` `w-fit`

## NativeSelect

- Only shadcn: `-translate-y-1/2` `absolute` `group/native-select` `has-[select:disabled]:opacity-50` `pointer-events-none` `relative` `right-2.5` `select-none` `size-4` `text-muted-foreground` `top-1/2` `w-fit`
