# navigation-menu: class differences from shadcn navigation-menu

Written by `pnpm exec tsx verification/class-fidelity/check.ts --write-findings` on the commit that added K6. The live list is `pnpm exec tsx verification/class-fidelity/check.ts --only navigation-menu`.

0 tokens only shadcn writes and 18 tokens only t0 writes, in 1 parts and variant values. shadcn's tokens are shown after the house table of `verification/class-fidelity/house.ts`.

For each line: make t0 write shadcn's token, or record why not as a row of `classDifferences` in `projects/registry/src/ui/navigation-menu/navigation-menu.meta.json`. Then delete the lines you fixed from `verification/class-fidelity/recorded.ts`.

## NavigationMenuViewport (no shadcn part of this name)

- Only t0: `bg-popover` `data-ending-style:opacity-0` `data-ending-style:scale-90` `data-starting-style:opacity-0` `data-starting-style:scale-90` `h-(--viewport-height)` `max-w-(--available-width)` `origin-(--transform-origin)` `outline-none` `overflow-hidden` `relative` `ring-1` `ring-foreground/10` `rounded-lg` `shadow` `text-popover-foreground` `transition-[opacity,transform,width,height,scale,translate]` `w-(--viewport-width)`

## Not compared

shadcn parts with classes and no local stand-in: `NavigationMenuPositioner`.
