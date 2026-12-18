# Style additions

A fragment in this folder gives a `cn-*` name that shadcn does not have a rule in each of shadcn's eight styles. It needs no clone of shadcn-ui/ui, and nobody edits one of those files. The ninth style, t0, is written by hand: add the rule of the name to `projects/registry/src/styles/style-t0.css` yourself. A test fails until it is there.

Add a name only for a look of its own. First try to compose a part that has a rule already, such as `buttonVariants`, `cn-input-group` or `cn-badge`. Then write layout, behaviour and motion as utilities in the component. A component needs one to three names here, and many need none.

## Write one

1. Write the name in the component: `cn-<component>-<part>`, and `cn-<component>-variant-<value>` for a variant.
2. Add it to `<folder>.json`, named after the component's folder under `projects/registry/src/ui`.
3. Run `pnpm exec tsx scripts/gen-style-additions.ts`, then `pnpm gen`, then `pnpm verify <folder> --prove`.

```json
{
  "cn-segmented-control": {
    "why": "The track of the control has the shape of a tab list and keeps its own height.",
    "like": "cn-tabs-list",
    "remove": [
      "group-data-[orientation=horizontal]/tabs:h-8",
      "group-data-[orientation=horizontal]/tabs:h-9",
      "group-data-[orientation=horizontal]/tabs:h-10",
      "group-data-[orientation=vertical]/tabs:rounded-2xl",
      "group-data-[orientation=vertical]/tabs:p-1",
      "data-[variant=line]:rounded-none"
    ],
    "add": ["h-8"],
    "styles": {
      "sera": { "remove": ["h-8"], "add": ["h-10"] }
    }
  }
}
```

| Key | What it holds |
| --- | --- |
| `why` | Why the look has a name of its own, and why it starts from `like`. Required. |
| `like` | A name that shadcn has a rule for in every style, or `null`. Each style starts from its own rule of that name, so the pill of rhea, the square corners of lyra and the spacing of each style carry over. Required. |
| `remove` | Tokens of the `like` rule to leave out. A token that only some styles have is fine. A token that no style has is an error. |
| `add` | Tokens to write after those, in every style. |
| `styles` | Where one style differs. Its `remove` applies after the shared `add` and may take off any token the style has by then. Its `add` comes last. |

Use `null` for `like` only when no rule is close. Then read the closest rule in all nine files and give each style its radius, border, shadow and padding under `styles`.

A list has one token per entry. Tokens are in the form the rest of the repo uses:

- `data-disabled:` and not `disabled:`, and logical sides such as `ps-2`. A `translate-x-*` has its `rtl:` twin beside it.
- Motion from a `motion-*` utility, or from `duration-motion-*` and `ease-motion-*`. No `duration-200`, no `duration-(--x)`, no `animate-pulse`, no `motion-reduce:`.
- No `transition-*` beside a utility that writes its own transition, such as `motion-press`. No driver (`motion-presence`, `motion-effects`, `motion-press`, `motion-morph`) beside another of those either. Only `motion-follow` takes one.
- A state as ui-sdk sets it: `data-open:` and not `data-[state=open]:`.
- No token that an added one overrides. To change `rounded-lg` to `rounded-full`, remove the first and add the second.

## What the script does

`scripts/gen-style-additions.ts` writes the rules of every fragment below a marker comment in each `projects/registry/src/styles/style-<name>.css`, sorted by name, and lists the names in `projects/registry/style-report.json` under `ruled` and `additions`. It changes nothing above the marker. `scripts/gen-styles.ts` runs the same step last, so a run with a clone keeps the additions. Commit the files it writes with the fragment.

It writes nothing and exits 1 when a token is not in the form above, a rule is empty in a style, `like` has no rule in a style, two fragments add one name, or shadcn has a rule of the name already. Change a rule of shadcn's with a patch of `projects/registry/style-patches.json` instead, which needs the clone.

`scripts/style-additions.test.ts` holds the committed files to the fragments and compiles them for the preview of the create page. A breakpoint a fragment uses must be in `FRAMED` of `scripts/create-preview.ts`. `pnpm gen` and that test also stop at a utility Tailwind does not know.

A pair of colors below 4.5:1 that K1 finds is fixed in the fragment, under `styles` when one style has it. It is never recorded as a finding.

In the tree of a style, the order of names in the class list decides between two names that set the same thing. In the preview of the create page the order in the stylesheet decides: shadcn's rules, then the additions by name. So do not let an addition and another name on one element set the same property.
