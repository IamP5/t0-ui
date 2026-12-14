# Icon additions

A file under `projects/registry/src` draws Lucide, and scripts write it for shadcn's other four icon libraries from the names in `projects/registry/icon-map.json`. A file that is a port of shadcn's gets its names from shadcn's file. A fragment in this folder names the icons of a file shadcn does not have. It needs no clone of shadcn-ui/ui, and nobody edits the map.

Every file of `ui`, `blocks`, `examples` and `components` that imports an icon from `@lucide/angular` needs a row. Without one, `pnpm gen` and `pnpm registry:build` stop with `has no names for it`.

## Write one

1. Write the component or block with its Lucide icons, as `projects/registry/src/agent/icons.md` says.
2. Name each icon of each file in `<folder>.json`, named after the component's folder under `ui`, or the block's under `blocks`.
3. Run `pnpm exec tsx scripts/gen-icon-additions.ts`, then `pnpm gen`.

```json
{
  "ui/stepper/stepper.ts": {
    "LucideCheck": "same",
    "LucideFlag": {
      "tabler": "IconFlag",
      "hugeicons": "Flag01Icon",
      "phosphor": "FlagIcon",
      "remixicon": "RiFlagLine"
    }
  }
}
```

- `"same"` takes the four names that shadcn's files give the same Lucide class. Where they differ, it takes the names most of those files have. Where no names are most frequent, the script prints the choices, and you write the four names of one.
- Otherwise write all four names, as the React package of each library exports them: `IconX` of Tabler, `XIcon` of Hugeicons and of Phosphor, `RiXLine` of Remix Icon. Pick the icon that says the same thing, not the one with the nearest name.
- An icon of Phosphor and of Remix Icon is a filled path, so its outline cannot be filled by a class. Where the component fills the icon, as a star of `ui/rating` is, name the solid one: `StarFillIcon` and `RiStarFill`.
- Use `"same"` for the usual meaning of an icon. Write the four names when the icon means something else here: a chevron that opens a list of values is `IconSelector` and `UnfoldMoreIcon` in shadcn's select, and `"same"` gives the chevron of an accordion.
- A file that imports a type or `LucideDynamicIcon` and no icon still needs its row, which is `{}`.
- Do not write the name in Lucide. It follows from the class.

Look a name up in the installed packages:

| Library | Where | Example |
| --- | --- | --- |
| Tabler | `node_modules/@tabler/icons/icons/outline` | `flag.svg` is `IconFlag` |
| Hugeicons | `node_modules/@hugeicons/core-free-icons/dist/esm` | `Flag01Icon.js` is `Flag01Icon` |
| Phosphor | `node_modules/@phosphor-icons/core/assets/regular` | `flag.svg` is `FlagIcon` |
| Phosphor, filled | `node_modules/@phosphor-icons/core/assets/fill` | `flag-fill.svg` is `FlagFillIcon` |
| Remix Icon | `node_modules/remixicon/icons/<category>` | `flag-line.svg` is `RiFlagLine` |

## What the script does

`scripts/gen-icon-additions.ts` writes one row per file into `uses` of the map, behind shadcn's rows, with the path of the fragment as `from`, and counts the map again. It changes no row of shadcn's. `scripts/gen-icon-map.ts` runs the same step last, so a run with a clone keeps the additions. Commit the map with the fragment.

It writes nothing and exits 1 when an installed package lacks a name, when the fragment names an icon the file does not import or leaves one out that it does, when the file does not exist, when two fragments name one file, or when shadcn's map already has the file. The icons of a file that shadcn has keep the names shadcn gives them.

Run it again after a change to the icons of any file in the map: `counts` also holds the number of `<svg>` elements that draw one. `scripts/icon-additions.test.ts` holds the committed map to the fragments and the files.
