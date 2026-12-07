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
  'button-group': [
    "ButtonGroupSeparator: t0 writes, shadcn does not: bg-border data-[orientation=horizontal]:h-px data-[orientation=horizontal]:w-full data-[orientation=vertical]:self-stretch data-[orientation=vertical]:w-px shrink-0",
  ],
  'dropdown-menu': [
    "DropdownMenuContent: t0 writes, shadcn does not: border-0",
    "DropdownMenuItem: shadcn writes, t0 does not: data-[variant=destructive]:focus:text-destructive data-inset:pl-7",
    "DropdownMenuItem: t0 writes, shadcn does not: data-[variant=destructive]:focus:text-[color:color-mix(in_oklab,var(--destructive),var(--foreground)_20%)] data-inset:ps-7",
    "DropdownMenuCheckboxItem: shadcn writes, t0 does not: data-inset:pl-7 pl-1.5 pr-8 right-2",
    "DropdownMenuCheckboxItem: t0 writes, shadcn does not: data-inset:ps-7 end-2 pe-8 ps-1.5",
    "DropdownMenuRadioItem: shadcn writes, t0 does not: data-inset:pl-7 pl-1.5 pr-8 right-2",
    "DropdownMenuRadioItem: t0 writes, shadcn does not: data-inset:ps-7 end-2 pe-8 ps-1.5",
    "DropdownMenuLabel: shadcn writes, t0 does not: data-inset:pl-7",
    "DropdownMenuLabel: t0 writes, shadcn does not: data-inset:ps-7",
    "DropdownMenuShortcut: shadcn writes, t0 does not: ml-auto",
    "DropdownMenuShortcut: t0 writes, shadcn does not: ms-auto",
    "DropdownMenuSubTrigger: shadcn writes, t0 does not: data-inset:pl-7 ml-auto",
    "DropdownMenuSubTrigger: t0 writes, shadcn does not: data-inset:ps-7 ms-auto rtl:-scale-x-100",
    "DropdownMenuSubContent: t0 writes, shadcn does not: border-0 w-(--anchor-width)",
  ],
  empty: [
    "emptyMediaVariants variant=icon: shadcn writes, t0 does not: flex items-center justify-center shrink-0",
  ],
  field: [
    "FieldLabel: t0 writes, shadcn does not: font-medium group-data-invalid/field:has-data-checked:text-[color:color-mix(in_oklab,var(--destructive),var(--foreground)_20%)] items-center peer-disabled:cursor-not-allowed peer-disabled:opacity-50 select-none text-sm",
    "FieldError: shadcn writes, t0 does not: flex flex-col gap-1 list-disc ml-4",
  ],
  'input-group': [
    "InputGroupInput: t0 writes, shadcn does not: aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20 bg-transparent border border-input dark:aria-invalid:border-destructive/50 dark:aria-invalid:ring-destructive/40 dark:bg-input/30 dark:disabled:bg-input/80 disabled:bg-input/50 disabled:cursor-not-allowed disabled:opacity-50 disabled:pointer-events-none file:bg-transparent file:border-0 file:font-medium file:h-6 file:inline-flex file:text-foreground file:text-sm focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 h-8 md:text-sm min-w-0 outline-none placeholder:text-muted-foreground px-2.5 py-1 rounded-lg text-base w-full",
    "InputGroupTextarea: t0 writes, shadcn does not: aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20 bg-transparent border border-input dark:aria-invalid:border-destructive/50 dark:aria-invalid:ring-destructive/40 dark:bg-input/30 dark:disabled:bg-input/80 disabled:bg-input/50 disabled:cursor-not-allowed disabled:opacity-50 field-sizing-content flex focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 md:text-sm min-h-16 outline-none placeholder:text-muted-foreground px-2.5 py-2 rounded-lg text-base w-full",
  ],
  'input-otp': [
    "InputOTP: t0 writes, shadcn does not: contents",
  ],
  'native-select': [
    "NativeSelectWrapper: t0 writes, shadcn does not: -translate-y-1/2 absolute group/native-select has-[select:disabled]:opacity-50 pointer-events-none relative right-2.5 select-none size-4 text-muted-foreground top-1/2 w-fit",
    "NativeSelect: shadcn writes, t0 does not: -translate-y-1/2 absolute group/native-select has-[select:disabled]:opacity-50 pointer-events-none relative right-2.5 select-none size-4 text-muted-foreground top-1/2 w-fit",
  ],
  'navigation-menu': [
    "NavigationMenuViewport: t0 writes, shadcn does not: bg-popover data-ending-style:opacity-0 data-ending-style:scale-90 data-starting-style:opacity-0 data-starting-style:scale-90 h-(--viewport-height) max-w-(--available-width) origin-(--transform-origin) outline-none overflow-hidden relative ring-1 ring-foreground/10 rounded-lg shadow text-popover-foreground transition-[opacity,transform,width,height,scale,translate] w-(--viewport-width)",
  ],
  popover: [
    "PopoverContent: shadcn writes, t0 does not: origin-(--transform-origin)",
    "PopoverArrow: t0 writes, shadcn does not: bg-popover border-foreground/10 data-[side=bottom]:-top-[5px] data-[side=bottom]:border-l data-[side=bottom]:border-t data-[side=left]:-right-[5px] data-[side=left]:border-r data-[side=left]:border-t data-[side=right]:-left-[5px] data-[side=right]:border-b data-[side=right]:border-l data-[side=top]:-bottom-[5px] data-[side=top]:border-b data-[side=top]:border-r rotate-45 rounded-[2px] size-2.5",
  ],
  select: [
    "SelectTrigger: t0 writes, shadcn does not: duration-motion-effects ease-motion-effects",
    "SelectContent: shadcn writes, t0 does not: data-[align-trigger=true]:animate-none",
    "SelectContent: t0 writes, shadcn does not: border-0 data-[align-trigger=true]:[--motion-duration:0s] data-[align-trigger=true]:[--motion-exit-duration:0s] p-0",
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
