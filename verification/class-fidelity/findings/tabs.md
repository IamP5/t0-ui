# tabs: class differences from shadcn tabs

Written by `pnpm exec tsx verification/class-fidelity/check.ts --write-findings` on the commit that added K6. The live list is `pnpm exec tsx verification/class-fidelity/check.ts --only tabs`.

29 tokens only shadcn writes and 11 tokens only t0 writes, in 3 parts and variant values. shadcn's tokens are shown after the house table of `verification/class-fidelity/house.ts`.

For each line: make t0 write shadcn's token, or record why not as a row of `classDifferences` in `projects/registry/src/ui/tabs/tabs.meta.json`. Then delete the lines you fixed from `verification/class-fidelity/recorded.ts`.

## tabsListVariants base

- Only shadcn: `data-[variant=line]:rounded-none` `group-data-[orientation=horizontal]/tabs:h-8` `group-data-[orientation=vertical]/tabs:flex-col` `group-data-[orientation=vertical]/tabs:h-fit`
- Only t0: `data-[orientation=horizontal]:h-8` `data-[orientation=vertical]:flex-col` `data-[orientation=vertical]:h-fit` `isolate` `relative`

## tabsListVariants variant=line

- Only t0: `rounded-none`

## TabsTrigger (t0 `TabsTab`)

- Only shadcn: `after:absolute` `after:bg-foreground` `after:opacity-0` `after:transition-opacity` `dark:data-[selected]:bg-input/30` `dark:data-[selected]:border-input` `dark:data-[selected]:text-foreground` `dark:group-data-[variant=line]/tabs-list:data-[selected]:bg-transparent` `dark:group-data-[variant=line]/tabs-list:data-[selected]:border-transparent` `data-[selected]:bg-background` `data-[selected]:text-foreground` `group-data-[orientation=horizontal]/tabs:after:bottom-[-5px]` `group-data-[orientation=horizontal]/tabs:after:h-0.5` `group-data-[orientation=horizontal]/tabs:after:inset-x-0` `group-data-[orientation=vertical]/tabs:after:-right-1` `group-data-[orientation=vertical]/tabs:after:inset-y-0` `group-data-[orientation=vertical]/tabs:after:w-0.5` `group-data-[variant=default]/tabs-list:data-[selected]:shadow-sm` `group-data-[variant=default]/tabs-list:data-active:shadow-sm` `group-data-[variant=line]/tabs-list:bg-transparent` `group-data-[variant=line]/tabs-list:data-[selected]:after:opacity-100` `group-data-[variant=line]/tabs-list:data-[selected]:bg-transparent` `group-data-[variant=line]/tabs-list:data-[selected]:shadow-none` `group-data-[variant=line]/tabs-list:data-active:shadow-none` `transition-all`
- Only t0: `dark:data-selected:text-foreground` `data-selected:text-foreground` `duration-motion-effects` `ease-motion-effects` `transition-colors`
