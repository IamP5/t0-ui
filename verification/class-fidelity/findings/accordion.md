# accordion: class differences from shadcn accordion

Written by `pnpm exec tsx verification/class-fidelity/check.ts --write-findings` on the commit that added K6. The live list is `pnpm exec tsx verification/class-fidelity/check.ts --only accordion`.

3 tokens only shadcn writes and 1 tokens only t0 writes, in 3 parts and variant values. shadcn's tokens are shown after the house table of `verification/class-fidelity/house.ts`.

For each line: make t0 write shadcn's token, or record why not as a row of `classDifferences` in `projects/registry/src/ui/accordion/accordion.meta.json`. Then delete the lines you fixed from `verification/class-fidelity/recorded.ts`.

## AccordionHeader (no shadcn part of this name)

- Only t0: `flex`

## AccordionTrigger

- Only shadcn: `flex`

## AccordionContent (t0 `AccordionPanel`)

- Only shadcn: `data-closed:animate-accordion-up` `data-open:animate-accordion-down`
