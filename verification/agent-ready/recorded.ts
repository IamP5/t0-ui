// K5 failures that were on main when the rule landed, by component. `pnpm test` passes while a
// component fails exactly as recorded here, and fails on any other failure and on a record that
// no longer happens. `pnpm verify <name>` prints each one as RECORDED.
//
// Never add a line to get a pass. Fix the demo or the lab, then delete the component's lines.
// How to read a failure: .claude/skills/verify-component/SKILL.md, "K5".
export const RECORDED: Readonly<Record<string, readonly string[]>> = {
  dialog: [
    'lab: <input> is a plain input, which an agent cannot see.',
  ],
  'dropdown-menu': [
    'lab: "Edit" names 2 components when a step sends setOpen: menu "Edit", tooltip "Edit".',
  ],
  popover: [
    'lab: 4 elements: <input> is a plain input, which an agent cannot see.',
  ],
};
