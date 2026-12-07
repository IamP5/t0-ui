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
};
