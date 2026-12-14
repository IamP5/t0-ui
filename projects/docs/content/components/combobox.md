---
title: Combobox
description: Autocomplete input with a list of suggestions.
links:
  doc: https://ui-sdk.dev/docs/components/combobox
  api: https://ui-sdk.dev/docs/components/combobox#api-reference
---

::preview name="combobox"

## Installation

:::code-tabs

:::tab value="cli" label="Command"

```bash
npx shadcn@4.24.1 add @t0/combobox
```

:::

:::tab value="manual" label="Manual"

:::steps

::step Install the following dependencies:

```bash
npm install @lucide/angular @ui-sdk/angular@0.1.0-beta.25 @ui-sdk/core@0.1.0-beta.25 clsx tailwind-merge
```

::step Install the required t0-ui dependencies:

```bash
npx shadcn@4.24.1 add @t0/button @t0/form-touch @t0/highlight @t0/input-group @t0/popup
```

::step Copy and paste the following code into your project.

::source name="combobox" title="components/ui/combobox/combobox.ts"

::step Update the import paths to match your project setup.

:::

:::

:::

## Usage

```ts
import {
  Combobox,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxInput,
  ComboboxInputGroup,
  ComboboxItem,
  ComboboxList,
} from '@/components/ui/combobox/combobox';
```

```angular-html showLineNumbers
<ng-container t0Combobox [items]="frameworks">
  <div t0ComboboxInputGroup>
    <input t0ComboboxInput aria-label="Framework" placeholder="Select a framework" />
  </div>
  <div t0ComboboxContent>
    <div t0ComboboxEmpty>No items found.</div>
    <div t0ComboboxList>
      @for (framework of frameworks; track framework) {
        <div t0ComboboxItem [value]="framework">{{ framework }}</div>
      }
    </div>
  </div>
</ng-container>
```

`t0Combobox` holds the value, the query and the open state, and draws no element, so it goes on an `ng-container`. shadcn/ui's `ComboboxInput` is two parts here: `t0ComboboxInputGroup` draws the box with the trigger and the clear button, and `t0ComboboxInput` goes on the `<input>` inside it. Name the input with a `t0FieldLabel` in the same `t0Field`, or with `aria-label`.

You write each item yourself. `[items]` on `t0Combobox` passes the same options as data, so the input can show the label of a value the list has not drawn yet.

The list opens 4 pixels below the input, which is ui-sdk's default. shadcn/ui sets 6. Bind `[sideOffset]="6"` on `t0ComboboxContent` for that gap.

## Composition

### Simple

A single-line input and a flat list (see [Basic](#basic)).

```text
t0Combobox
├── t0ComboboxInputGroup
│   └── t0ComboboxInput
└── t0ComboboxContent
    ├── t0ComboboxEmpty
    └── t0ComboboxList
        ├── t0ComboboxItem
        └── t0ComboboxItem
```

### With chips

Multi-select with `multiple`, chips, and a chips input (see [Multiple](#multiple)).

```text
t0Combobox
├── t0ComboboxChips
│   ├── t0ComboboxChip
│   ├── t0ComboboxChip
│   └── t0ComboboxChipsInput
└── t0ComboboxContent
    ├── t0ComboboxEmpty
    └── t0ComboboxList
        ├── t0ComboboxItem
        └── t0ComboboxItem
```

### With groups

Items in each `t0ComboboxGroup`, with a separator between groups (see [Groups](#groups)). shadcn/ui's `ComboboxCollection` has no part here: an `@for` inside each group draws its items.

```text
t0Combobox
├── t0ComboboxInputGroup
│   └── t0ComboboxInput
└── t0ComboboxContent
    ├── t0ComboboxEmpty
    └── t0ComboboxList
        ├── t0ComboboxGroup
        │   ├── t0ComboboxGroupLabel
        │   ├── t0ComboboxItem
        │   └── t0ComboboxItem
        ├── t0ComboboxSeparator
        └── t0ComboboxGroup
            ├── t0ComboboxGroupLabel
            ├── t0ComboboxItem
            └── t0ComboboxItem
```

## Custom Items

When your items are objects, give each `t0ComboboxItem` a string `value` and its `label`. The label is the text that filtering matches and the input shows once the item is chosen. This is shadcn/ui's `itemToStringValue`.

```angular-ts showLineNumbers
import { Component } from '@angular/core';
import {
  Combobox,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxInput,
  ComboboxInputGroup,
  ComboboxItem,
  ComboboxList,
} from '@/components/ui/combobox/combobox';

@Component({
  selector: 'app-combobox-custom-items',
  imports: [Combobox, ComboboxContent, ComboboxEmpty, ComboboxInput, ComboboxInputGroup, ComboboxItem, ComboboxList],
  template: `
    <ng-container t0Combobox [items]="frameworks">
      <div t0ComboboxInputGroup>
        <input t0ComboboxInput aria-label="Framework" placeholder="Select a framework" />
      </div>
      <div t0ComboboxContent>
        <div t0ComboboxEmpty>No items found.</div>
        <div t0ComboboxList>
          @for (framework of frameworks; track framework.value) {
            <div t0ComboboxItem [value]="framework.value" [label]="framework.label">
              {{ framework.label }}
            </div>
          }
        </div>
      </div>
    </ng-container>
  `,
})
export class ComboboxCustomItems {
  protected readonly frameworks = [
    { label: 'Next.js', value: 'next' },
    { label: 'SvelteKit', value: 'sveltekit' },
    { label: 'Nuxt', value: 'nuxt' },
  ];
}
```

To keep whole objects as the value, bind `[itemToValue]` and `[itemToLabel]` on `t0Combobox` instead.

## Multiple Selection

Use `multiple` with chips for multi-select behavior.

```angular-ts showLineNumbers
import { Component, signal } from '@angular/core';
import {
  Combobox,
  ComboboxChip,
  ComboboxChips,
  ComboboxChipsInput,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxItem,
  ComboboxList,
} from '@/components/ui/combobox/combobox';

@Component({
  selector: 'app-combobox-multiple',
  imports: [
    Combobox,
    ComboboxChip,
    ComboboxChips,
    ComboboxChipsInput,
    ComboboxContent,
    ComboboxEmpty,
    ComboboxItem,
    ComboboxList,
  ],
  template: `
    <ng-container t0Combobox multiple [items]="frameworks" [(value)]="value">
      <div t0ComboboxChips #chips>
        @for (item of value(); track item) {
          <span t0ComboboxChip [value]="item">{{ item }}</span>
        }
        <input t0ComboboxChipsInput aria-label="Frameworks" placeholder="Add framework" />
      </div>
      <div t0ComboboxContent [anchor]="chips">
        <div t0ComboboxEmpty>No items found.</div>
        <div t0ComboboxList>
          @for (item of frameworks; track item) {
            <div t0ComboboxItem [value]="item">{{ item }}</div>
          }
        </div>
      </div>
    </ng-container>
  `,
})
export class ComboboxMultiple {
  protected readonly frameworks = ['Next.js', 'SvelteKit', 'Nuxt.js', 'Remix', 'Astro'];
  protected readonly value = signal<string[]>([]);
}
```

The template variable on `t0ComboboxChips`, bound to `[anchor]` on the content, makes the list as wide as the chips. It is shadcn/ui's `useComboboxAnchor`.

## Basic

A simple combobox with a list of frameworks.

::preview name="combobox-basic"

## Multiple

A combobox with multiple selection using `multiple` and `t0ComboboxChips`.

::preview name="combobox-multiple"

## Clear Button

Use `showClear` on `t0ComboboxInputGroup` to show a clear button. It shows while there is a value or a query, and takes the place of the trigger.

::preview name="combobox-clear"

## Groups

Use `t0ComboboxGroup`, `t0ComboboxGroupLabel` and `t0ComboboxSeparator` to group items.

::preview name="combobox-groups"

## Custom Items

You can render any content inside `t0ComboboxItem`. Set its `label` so filtering and the input use the right text.

::preview name="combobox-custom"

## Invalid

Use the `aria-invalid` attribute on `t0ComboboxInput` to make the combobox invalid. The input group around it takes the error color.

::preview name="combobox-invalid"

## Disabled

Use `disabled` on `t0Combobox` to disable the combobox.

::preview name="combobox-disabled"

## Auto Highlight

Use `[autoHighlight]="true"` on `t0Combobox` to highlight the first item as you type, so Enter chooses it.

::preview name="combobox-auto-highlight"

## Popup

You can open the combobox from a button with `t0ComboboxTrigger` and a `t0ComboboxValue` inside it. Move the input group inside `t0ComboboxContent` with `[showTrigger]="false"`. Bind `[anchor]="trigger.element"` on the content, and put focus back on the button with `(openChangeComplete)="!$event && trigger.element.focus()"`. The demo also empties the query each time the list opens, so it shows every country again.

::preview name="combobox-popup"

## Input Group

You can add an addon to the combobox by putting a `t0InputGroupAddon` inside `t0ComboboxInputGroup`.

::preview name="combobox-input-group"

## RTL

To enable RTL support in t0-ui, see the [RTL configuration guide](/docs/rtl).

::preview name="combobox-rtl" direction="rtl" align="start"

## Highlight

Add a `t0ComboboxHighlight` as the first child of the list. It draws the background of the highlighted item, and glides when you move to another one with the mouse or the keyboard. It keeps up with an arrow key that you hold. Focus stays in the input. With reduced motion, or with the motion level at `none`, it does not glide.

::preview name="combobox-highlight"

```text
t0ComboboxList
├── t0ComboboxHighlight
├── t0ComboboxItem
└── t0ComboboxItem
```

## Animated Chips

Chips that grow in when you choose an item and shrink away when you take one out, while the others glide to their new places. `t0Flip` moves those. `presenceList` from `@/lib/presence` keeps a chip in the template until `t0Presence` has played its exit. Install both with `npx shadcn@4.24.1 add @t0/presence @t0/flip`.

::preview name="combobox-animated-chips"

## API Reference

Each part is a directive or component that puts a ui-sdk combobox part on an element you write. See the [ui-sdk](https://ui-sdk.dev/docs/components/combobox#api-reference) documentation for every input.

### Combobox

The `t0Combobox` directive holds the value, the query and the open state. It draws no element of its own.

| Input or output        | Type                                         | Default      |
| ---------------------- | -------------------------------------------- | ------------ |
| `value`                | `T \| T[] \| null`                           | -            |
| `defaultValue`         | `T \| T[] \| null`                           | `null`       |
| `query`                | `string`                                     | -            |
| `open`                 | `boolean`                                    | -            |
| `items`                | `ListData<T>`                                | -            |
| `multiple`             | `boolean`                                    | `false`      |
| `autoHighlight`        | `boolean \| "always" \| "selected"`          | `false`      |
| `filter`               | `"contains" \| "startsWith" \| fn \| false`  | `"contains"` |
| `itemToValue`          | `(value: T) => string`                       | -            |
| `itemToLabel`          | `(value: T) => string`                       | -            |
| `disabled`             | `boolean`                                    | `false`      |
| `readOnly`             | `boolean`                                    | `false`      |
| `required`             | `boolean`                                    | `false`      |
| `name`                 | `string`                                     | -            |
| `(valueChange)`        | `T \| T[] \| null`                           | -            |
| `(queryChange)`        | `string`                                     | -            |
| `(openChange)`         | `boolean`                                    | -            |
| `(openChangeComplete)` | `boolean`                                    | -            |

`autoHighlight` takes more than `true` and `false`, so it is bound as `[autoHighlight]="true"`, not written bare.

### ComboboxInputGroup and ComboboxInput

`t0ComboboxInputGroup` goes on the element around the input and draws the trigger and the clear button after its content. `t0ComboboxInput` goes on the `input` element.

| Input         | Type         | Default |
| ------------- | ------------ | ------- |
| `showTrigger` | `boolean`    | `true`  |
| `showClear`   | `boolean`    | `false` |
| `class`       | `ClassValue` | -       |

### ComboboxContent

The `t0ComboboxContent` directive goes on the element that holds the list.

| Input         | Type                                                                                           | Default    |
| ------------- | ---------------------------------------------------------------------------------------------- | ---------- |
| `side`        | `"top" \| "bottom" \| "left" \| "right" \| "start" \| "end" \| "inline-start" \| "inline-end"` | `"bottom"` |
| `align`       | `"start" \| "center" \| "end"`                                                                 | `"start"`  |
| `sideOffset`  | `number`                                                                                       | `4`        |
| `alignOffset` | `number`                                                                                       | `0`        |
| `anchor`      | `Element \| string \| null`                                                                    | -          |
| `keepMounted` | `boolean`                                                                                      | `false`    |

### ComboboxItem

The `t0ComboboxItem` component goes on each option and draws a check while it is selected. With `multiple`, where the list stays open, a check that is set is drawn in from its start edge.

| Input      | Type       | Default |
| ---------- | ---------- | ------- |
| `value`    | `T`        | -       |
| `label`    | `string`   | -       |
| `keywords` | `string[]` | -       |
| `disabled` | `boolean`  | `false` |

### ComboboxHighlight

The `t0ComboboxHighlight` directive goes on an empty `span`, the first child of a `t0ComboboxList`. shadcn/ui has no such part.

| Input   | Type         | Default |
| ------- | ------------ | ------- |
| `class` | `ClassValue` | -       |

It takes its place, its size and its corners from the highlighted item, and its color from the style. To change the color, set the two accent variables on the list. The highlight reads the first, and the items read the second for their text and icons:

```angular-html
<div t0ComboboxList class="[--accent:var(--primary)] [--accent-foreground:var(--primary-foreground)]">
  <span t0ComboboxHighlight></span>
  <div t0ComboboxItem value="apple">Apple</div>
</div>
```

### ComboboxChips, ComboboxChip and ComboboxChipsInput

`t0ComboboxChips` holds the chips and the input of a multiple selection. `t0ComboboxChip` shows one value and draws a button that removes it; `[showRemove]="false"` leaves the button out. `t0ComboboxChipsInput` goes on the `input` element after the chips.

### ComboboxTrigger and ComboboxValue

`t0ComboboxTrigger` goes on a `button` element, opens the list and draws a chevron after its content. It takes `variant`, `size` and `class` as `t0Button` does. `t0ComboboxValue` goes on a `span` inside it and shows the chosen item's label.

### ComboboxGroup, ComboboxGroupLabel, ComboboxSeparator and ComboboxEmpty

`t0ComboboxGroup` groups items, and `t0ComboboxGroupLabel` names the group it sits in. It is shadcn/ui's `ComboboxLabel`. `t0ComboboxSeparator` draws a line between groups. `t0ComboboxEmpty` shows while no item matches the query.
