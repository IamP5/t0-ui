// K5 failures that were on main when the rule landed, by component. `pnpm test` passes while a
// component fails exactly as recorded here, and fails on any other failure and on a record that
// no longer happens. `pnpm verify <name>` prints each one as RECORDED.
//
// Never add a line to get a pass. Fix the demo or the lab, then delete the component's lines.
// How to read a failure: .claude/skills/verify-component/SKILL.md, "K5".
export const RECORDED: Readonly<Record<string, readonly string[]>> = {
  badge: [
    'lab: <a t0badge> "default link" is a plain a, which an agent cannot see.',
    'lab: <a t0badge> "secondary link" is a plain a, which an agent cannot see.',
    'lab: <a t0badge> "destructive link" is a plain a, which an agent cannot see.',
    'lab: <a t0badge> "outline link" is a plain a, which an agent cannot see.',
    'lab: <a t0badge> "ghost link" is a plain a, which an agent cannot see.',
    'lab: <a t0badge> "link link" is a plain a, which an agent cannot see.',
    'lab: <a t0badge> "default" is a plain a, which an agent cannot see.',
    'lab: <a t0badge> "secondary" is a plain a, which an agent cannot see.',
    'lab: <a t0badge> "destructive" is a plain a, which an agent cannot see.',
    'lab: <a t0badge> "outline" is a plain a, which an agent cannot see.',
    'lab: <a t0badge> "ghost" is a plain a, which an agent cannot see.',
    'lab: <a t0badge> "link" is a plain a, which an agent cannot see.',
    'lab: <a t0badge> "Invalid" is a plain a, which an agent cannot see.',
  ],
  button: [
    'lab: "Add, icon" names 4 components when a step sends press: button "Add, icon", button "Add, icon-lg", button "Add, icon-sm", button "Add, icon-xs".',
    'lab: "Link" names 5 components when a step sends press: button "Link", button "link default", button "link lg", button "link sm", button "link xs".',
  ],
  card: [
    'demo: "Login" names 2 components when a step sends press: button "Login with Google", button "Login".',
    'demo: <a> "Forgot your password?" is a plain a, which an agent cannot see.',
    'lab: "Edit" names 2 components when a step sends press: button "Edit", button "Edit".',
    'lab: "Save" names 2 components when a step sends press: button "Save", button "Save".',
    'lab: "Cancel" names 2 components when a step sends press: button "Cancel", button "Cancel".',
  ],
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
