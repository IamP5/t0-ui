# dropdown-menu: class differences from shadcn dropdown-menu

Written by `pnpm exec tsx verification/class-fidelity/check.ts --write-findings` on the commit that added K6. The live list is `pnpm exec tsx verification/class-fidelity/check.ts --only dropdown-menu`.

14 tokens only shadcn writes and 18 tokens only t0 writes, in 8 parts and variant values. shadcn's tokens are shown after the house table of `verification/class-fidelity/house.ts`.

For each line: make t0 write shadcn's token, or record why not as a row of `classDifferences` in `projects/registry/src/ui/dropdown-menu/dropdown-menu.meta.json`. Then delete the lines you fixed from `verification/class-fidelity/recorded.ts`.

## DropdownMenuContent (t0 `MenuContent`)

- Only t0: `border-0`

## DropdownMenuItem (t0 `MenuItem`)

- Only shadcn: `data-[variant=destructive]:focus:text-destructive` `data-inset:pl-7`
- Only t0: `data-[variant=destructive]:focus:text-[color:color-mix(in_oklab,var(--destructive),var(--foreground)_20%)]` `data-inset:ps-7`

## DropdownMenuCheckboxItem (t0 `MenuCheckboxItem`)

- Only shadcn: `data-inset:pl-7` `pl-1.5` `pr-8` `right-2`
- Only t0: `data-inset:ps-7` `end-2` `pe-8` `ps-1.5`

## DropdownMenuRadioItem (t0 `MenuRadioItem`)

- Only shadcn: `data-inset:pl-7` `pl-1.5` `pr-8` `right-2`
- Only t0: `data-inset:ps-7` `end-2` `pe-8` `ps-1.5`

## DropdownMenuLabel (t0 `MenuLabel`)

- Only shadcn: `data-inset:pl-7`
- Only t0: `data-inset:ps-7`

## DropdownMenuShortcut (t0 `MenuShortcut`)

- Only shadcn: `ml-auto`
- Only t0: `ms-auto`

## DropdownMenuSubTrigger (t0 `MenuSubTrigger`)

- Only shadcn: `data-inset:pl-7` `ml-auto`
- Only t0: `data-inset:ps-7` `ms-auto` `rtl:-scale-x-100`

## DropdownMenuSubContent (t0 `MenuSubContent`)

- Only t0: `border-0` `w-(--anchor-width)`
