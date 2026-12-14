---
title: Expanding Search
description: An icon button that widens into a search input when you press it.
---

::preview name="expanding-search"

## Installation

:::code-tabs

:::tab value="cli" label="Command"

```bash
npx shadcn@4.24.1 add @t0/expanding-search
```

:::

:::tab value="manual" label="Manual"

:::steps

::step Install the following dependencies:

```bash
npm install @ui-sdk/angular@0.1.0-beta.25 @ui-sdk/core@0.1.0-beta.25 class-variance-authority clsx tailwind-merge
```

::step Install the required t0-ui dependencies:

```bash
npx shadcn@4.24.1 add @t0/button @t0/form-touch @t0/input
```

::step Copy and paste the following code into your project.

::source name="expanding-search" title="components/ui/expanding-search/expanding-search.ts"

::step Update the import paths to match your project setup.

:::

:::

:::

## Usage

```ts
import {
  ExpandingSearch,
  ExpandingSearchInput,
  ExpandingSearchTrigger,
} from '@/components/ui/expanding-search/expanding-search';
```

```angular-html
<div t0ExpandingSearch aria-label="Search projects">
  <button t0ExpandingSearchTrigger><svg lucideSearch /></button>
  <input t0ExpandingSearchInput type="search" placeholder="Search projects" />
</div>
```

Press the button to open the search. The input takes focus. Escape closes it and returns focus to the button. Focus that leaves an empty search closes it too. A search with text in it stays open.

Closing empties the input, so a closed search never filters a page without saying so. Bind `[(value)]` on the input to read the text.

The search is a landmark of the page, so give it an `aria-label` or an `aria-labelledby`. The button and the input take the same name.

For a search that is always open, use [Input Group](/docs/components/input-group). To show results in a list under the input, use [Combobox](/docs/components/combobox) or [Command](/docs/components/command).

## Composition

Use the following composition to build an expanding search:

```text
t0ExpandingSearch
├── t0ExpandingSearchTrigger
└── t0ExpandingSearchInput
```

Anything else you put in `t0ExpandingSearch` comes after the input, and is out of reach while the search is closed.

## Header

The search takes the room it needs, and what is beside it makes place. Add `ms-auto` to rest it at the end of a row, so it grows toward the start. It is never wider than its container.

::preview name="expanding-search-header"

## Clear Button

Put a `t0InputGroupAddon` with a button after the input. Return focus to the input when the button empties it, because the search closes when focus leaves it empty.

::preview name="expanding-search-filter"

## Shortcut

Call `expand()` to open the search from anywhere, such as a key. It focuses the input.

::preview name="expanding-search-shortcut"

## Form

Put `t0ExpandingSearch` on a `form` to search with Enter. Set `defaultOpen` when the input has text at first, as on a page of results.

::preview name="expanding-search-form"

## Width

The input is `w-56` wide. Set another width on it. With `w-screen` the search fills its container.

```angular-html
<input t0ExpandingSearchInput class="w-screen" />
```

## API Reference

### ExpandingSearch

The `t0ExpandingSearch` component goes on any element, such as a `div` or a `form`.

| Input         | Type      | Default |
| ------------- | --------- | ------- |
| `open`        | `boolean` | -       |
| `defaultOpen` | `boolean` | `false` |
| `class`       | `string`  | -       |

With `defaultOpen` the search is open at first, and does not take focus.

| Output               | Type                          |
| -------------------- | ----------------------------- |
| `(openChange)`       | `boolean`                     |
| `(beforeOpenChange)` | `{ value, reason, cancel() }` |

`reason` is `"trigger-press"`, `"escape-key"`, `"focus-out"` or `"imperative"`. Call `cancel()` to keep the search as it is.

Export it with `#search="t0ExpandingSearch"` to call `expand()` and `collapse()` from the template.

### ExpandingSearchTrigger

The `t0ExpandingSearchTrigger` directive goes on a `button` element, and holds the icon. While the search is open, the icon stands before the text and the button cannot be reached.

| Input      | Type      | Default |
| ---------- | --------- | ------- |
| `disabled` | `boolean` | `false` |
| `class`    | `string`  | -       |

It takes the other inputs of [Button](/docs/components/button) too, but for `variant` and `size`, and emits `(action)`.

### ExpandingSearchInput

The `t0ExpandingSearchInput` directive goes on an `input` element.

| Input          | Type      | Default |
| -------------- | --------- | ------- |
| `value`        | `string`  | -       |
| `defaultValue` | `string`  | -       |
| `disabled`     | `boolean` | `false` |
| `readOnly`     | `boolean` | `false` |
| `required`     | `boolean` | `false` |
| `class`        | `string`  | -       |

| Output                | Type                          |
| --------------------- | ----------------------------- |
| `(valueChange)`       | `string`                      |
| `(beforeValueChange)` | `{ value, reason, cancel() }` |
| `(touch)`             | `void`                        |

It has the inputs and outputs of [Input](/docs/components/input), and all attributes of an `input`, such as `name` and `placeholder`, work as usual.
