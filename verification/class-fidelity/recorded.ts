// K6 failures that were on main when the rule landed, by component. `pnpm verify <name>` and
// `pnpm verify` pass while a component fails exactly as recorded here, and fail on any other
// difference from shadcn and on a line here that no longer happens. So this list can only shrink.
// A component that is not listed must pass: a new port is never added here.
//
// Never add a line to get a pass. Make the part write shadcn's tokens, or record why it does not
// in `classDifferences` of its meta.json, then delete the lines that no longer happen, and the
// component's entry once it is empty. What each line means, per part:
// verification/class-fidelity/findings/<name>.md, and .claude/skills/verify-component/SKILL.md, "K6".
export const RECORDED: Readonly<Record<string, readonly string[]>> = {
  accordion: [
    "AccordionHeader: t0 writes, shadcn does not: flex",
    "AccordionTrigger: shadcn writes, t0 does not: flex",
    "AccordionContent: shadcn writes, t0 does not: data-closed:animate-accordion-up data-open:animate-accordion-down",
  ],
  button: [
    "buttonVariants base: t0 writes, shadcn does not: data-pending:**:data-[show=idle]:hidden data-pending:cursor-progress not-data-pending:**:data-[show=pending]:hidden",
  ],
  empty: [
    "emptyMediaVariants variant=icon: shadcn writes, t0 does not: flex items-center justify-center shrink-0",
  ],
  field: [
    "FieldLabel: t0 writes, shadcn does not: font-medium group-data-invalid/field:has-data-checked:text-[color:color-mix(in_oklab,var(--destructive),var(--foreground)_20%)] items-center peer-disabled:cursor-not-allowed peer-disabled:opacity-50 select-none text-sm",
    "FieldError: shadcn writes, t0 does not: flex flex-col gap-1 list-disc ml-4",
  ],
  switch: [
    "Switch: shadcn writes, t0 does not: group-data-[size=sm]/switch:data-checked:translate-x-[calc(100%-2px)] group-data-[size=sm]/switch:data-unchecked:translate-x-0",
  ],
  table: [
    "TableContainer: t0 writes, shadcn does not: overflow-x-auto relative w-full",
    "Table: shadcn writes, t0 does not: overflow-x-auto relative w-full",
  ],
  tabs: [
    "tabsListVariants base: shadcn writes, t0 does not: data-[variant=line]:rounded-none group-data-[orientation=horizontal]/tabs:h-8 group-data-[orientation=vertical]/tabs:flex-col group-data-[orientation=vertical]/tabs:h-fit",
    "tabsListVariants base: t0 writes, shadcn does not: data-[orientation=horizontal]:h-8 data-[orientation=vertical]:flex-col data-[orientation=vertical]:h-fit isolate relative",
    "tabsListVariants variant=line: t0 writes, shadcn does not: rounded-none",
    "TabsTrigger: shadcn writes, t0 does not: after:absolute after:bg-foreground after:opacity-0 after:transition-opacity dark:data-[selected]:bg-input/30 dark:data-[selected]:border-input dark:data-[selected]:text-foreground dark:group-data-[variant=line]/tabs-list:data-[selected]:bg-transparent dark:group-data-[variant=line]/tabs-list:data-[selected]:border-transparent data-[selected]:bg-background data-[selected]:text-foreground group-data-[orientation=horizontal]/tabs:after:bottom-[-5px] group-data-[orientation=horizontal]/tabs:after:h-0.5 group-data-[orientation=horizontal]/tabs:after:inset-x-0 group-data-[orientation=vertical]/tabs:after:-right-1 group-data-[orientation=vertical]/tabs:after:inset-y-0 group-data-[orientation=vertical]/tabs:after:w-0.5 group-data-[variant=default]/tabs-list:data-[selected]:shadow-sm group-data-[variant=default]/tabs-list:data-active:shadow-sm group-data-[variant=line]/tabs-list:bg-transparent group-data-[variant=line]/tabs-list:data-[selected]:after:opacity-100 group-data-[variant=line]/tabs-list:data-[selected]:bg-transparent group-data-[variant=line]/tabs-list:data-[selected]:shadow-none group-data-[variant=line]/tabs-list:data-active:shadow-none transition-all",
    "TabsTrigger: t0 writes, shadcn does not: dark:data-selected:text-foreground data-selected:text-foreground duration-motion-effects ease-motion-effects transition-colors",
  ],
};
