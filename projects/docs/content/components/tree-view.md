---
title: Tree View
description: A list of items inside items, such as files in folders, with branches that open and close.
---

::preview name="tree-view" previewClass="h-140"

## Installation

:::code-tabs

:::tab value="cli" label="Command"

```bash
npx shadcn@4.24.1 add @t0/tree-view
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
npx shadcn@4.24.1 add @t0/highlight
```

::step Copy and paste the following code into your project.

::source name="tree-view" title="components/ui/tree-view/tree-view.ts"

::step Update the import paths to match your project setup.

:::

:::

:::

## Usage

```ts
import { Tree, TreeHighlight, TreeItems } from '@/components/ui/tree-view/tree-view';
```

Give the tree its `items`, and write one `t0TreeItems` inside it. It draws a row for each item, at every depth.

```ts
import type { TreeItemData } from '@ui-sdk/angular/tree';

readonly items: TreeItemData[] = [
  {
    value: 'account',
    label: 'Account',
    children: [
      { value: 'profile', label: 'Profile' },
      { value: 'security', label: 'Security' },
    ],
  },
  { value: 'team', label: 'Team' },
];
```

```angular-html
<div t0Tree aria-label="Settings" [items]="items">
  <span t0TreeHighlight></span>
  <div t0TreeItems></div>
</div>
```

Each `value` is unique in the tree. An item with `children` is a branch, also when the list is empty.

For files, pass `paths` in place of `items`. Folders become branches and come before files, and a path that ends in `/` is an empty folder.

```angular-html
<div t0Tree aria-label="Files" [paths]="['src/main.ts', 'src/app/app.ts', 'package.json']">
  <div t0TreeItems></div>
</div>
```

To draw more than the label in a row, write an `ng-template` in `t0TreeItems`. It gets the item, and the `state` of its row.

```angular-html
<div t0TreeItems>
  <ng-template let-item let-state="state">
    @if (state.branch) {
      <svg lucideFolder />
    } @else {
      <svg lucideFile />
    }
    <span>{{ item.label }}</span>
  </ng-template>
</div>
```

Set `defaultValue` to choose the item selected at first and `defaultExpanded` to open branches, or bind `[(value)]` and `[(expanded)]` to own the state.

## Composition

Use the following composition to build a tree view from data:

```text
t0Tree
├── t0TreeHighlight
└── t0TreeItems
```

You can also write the rows yourself:

```text
t0Tree
├── t0TreeHighlight
├── t0TreeItem
│   ├── t0TreeItemLabel
│   │   ├── t0TreeItemIndicator
│   │   └── t0TreeItemCheckbox
│   └── t0TreeGroup
│       ├── t0TreeItem
│       └── t0TreeItem
└── t0TreeItem
```

```angular-html
<div t0Tree aria-label="Files">
  <div t0TreeItem value="src">
    <span t0TreeItemLabel>
      <span t0TreeItemIndicator></span>
      <span>src</span>
    </span>
    <div t0TreeGroup>
      <div t0TreeItem value="src/main.ts">
        <span t0TreeItemLabel>
          <span t0TreeItemIndicator></span>
          <span>main.ts</span>
        </span>
      </div>
    </div>
  </div>
</div>
```

Give a leaf a `t0TreeItemIndicator` too. It is an empty place there, and keeps the text in line with the branches. A group you write stays in the page while it is closed. `t0TreeItems` adds a group when its branch opens.

A group opens to the height of its rows, and the chevron turns with it. With reduced motion both change at once.

## Highlight

Add a `t0TreeHighlight` and one background glides to the selected row. Without it each row draws its own, and nothing glides.

The highlight is on the row of the current page in a tree of links. It is off with `mode="multiple"`, where several rows can be selected. While the branch around the selected row opens or closes, the row draws the background itself.

## Keyboard

The tree is one tab stop.

| Key                     | Action                                                                  |
| ----------------------- | ----------------------------------------------------------------------- |
| Down, Up                | Goes to the next or previous row.                                       |
| Right                   | Opens a branch, or goes to its first child.                             |
| Left                    | Closes a branch, or goes to the branch around the item.                 |
| Home, End               | Goes to the first or last row.                                          |
| Enter                   | Selects the item and opens or closes a branch, or follows a link.       |
| Space                   | Checks an item that has a checkbox. Else it selects the item.           |
| Alt+Right, Alt+Left     | Opens or closes a branch with all branches in it.                       |
| `*`                     | Opens all branches beside the item.                                     |
| A letter                | Goes to the next row that starts with it.                               |

In right-to-left text Left and Right swap.

## Checkboxes

Set `checkable` to give each item a checkbox. A branch checks everything in it, and shows a dash while some of it is checked. `[(checked)]` holds the values of the checked leaves, and `checkStrategy` changes which values it lists. The checked items are apart from the selected one, so set `mode="none"` when the tree only needs checkboxes.

The box and Space check an item. With `mode="none"` a press on the rest of the row of a leaf does nothing by itself. Let `(action)` check it, as the demo does. It also runs for a branch, which the same press opens.

::preview name="tree-view-checkboxes" previewClass="h-96"

In rows you write yourself, add a `t0TreeItemCheckbox` after the indicator.

## Multiple Selection

Set `mode="multiple"` to select several items. The value is then a list. A press adds a row or takes it out, and a press with Shift selects a range. Here `[expandOnPress]="false"` leaves opening a branch to its chevron.

::preview name="tree-view-multiple" previewClass="h-96"

## Links

Give an item an `href` and its row is a link. Set `mode="none"`, and `current` to the value of the page that is open. The branches around it open by themselves, and `aria-current` marks it.

::preview name="tree-view-links"

A link the browser follows loads a new page. With the Angular router, write the rows yourself and put `routerLink` on the label. Import `RouterLink` from `@angular/router`.

```angular-html
<div t0Tree aria-label="Guide" mode="none" [current]="page()">
  <span t0TreeHighlight></span>
  @for (item of pages; track item.value) {
    <div t0TreeItem [value]="item.value" [disabled]="item.disabled">
      <a t0TreeItemLabel [routerLink]="item.disabled ? null : item.href">
        <span t0TreeItemIndicator></span>
        <span>{{ item.label }}</span>
      </a>
    </div>
  }
</div>
```

`page()` is the value of the open page, which you read from the router. To keep `t0TreeItems`, follow the link in `(action)`. Leave a press with a modifier key to the browser, which then opens a new tab.

```ts
protected follow({ value, event }: TreeAction) {
  const press = event as MouseEvent | undefined;
  const href = (press?.target as Element | null)?.closest('a')?.getAttribute('href');
  if (!href || press?.metaKey || press?.ctrlKey || press?.shiftKey || press?.altKey) return;
  press?.preventDefault();
  this.router.navigateByUrl(href);
}
```

## Lines

Add `lines` to draw a line down the children of each open branch.

::preview name="tree-view-lines" previewClass="h-96"

## Disabled

Set `disabled` on an item or on the tree. A disabled item keeps its place in the arrow keys, so a screen reader still finds it, but it cannot be selected, checked, opened or followed. Add `[focusableWhenDisabled]="false"` to the tree to skip it.

::preview name="tree-view-disabled"

## Loading Children

Give a branch an empty `children` list and set `loadChildren`. It runs when the branch first opens. Add the children to your items and let the promise resolve, and the branch opens. The chevron is a spinner while it waits. After a failure it is a retry icon, and the next press tries again. Say so in the row too, with the `failed` of its `state`. Here the first load of `archive` fails.

::preview name="tree-view-loading" previewClass="h-120"

The same spinner shows in a row whose `(action)` is given a promise with `$event.waitUntil()`, such as a file that takes time to open.

## Controller

A `createTreeController()` opens and closes branches and selects items from code. `reveal` opens the branches around an item, scrolls to it and focuses it.

::preview name="tree-view-controller" previewClass="h-96"

## Indent

A row is one `--tree-indent` further in for each level. Set the variable on the tree to change it.

```angular-html
<div t0Tree aria-label="Files" class="[--tree-indent:--spacing(6)]" [items]="items">
  <div t0TreeItems></div>
</div>
```

## API Reference

### Tree

The `t0Tree` directive goes on any element and wraps the ui-sdk tree. Give it an `aria-label`.

| Input                   | Type                                                 | Default    |
| ----------------------- | ---------------------------------------------------- | ---------- |
| `items`                 | `TreeItemData[]`                                     | -          |
| `paths`                 | `string[]`                                           | -          |
| `mode`                  | `"single" \| "multiple" \| "none"`                   | `"single"` |
| `value`                 | `string \| null`, or `string[]` with `"multiple"`    | -          |
| `defaultValue`          | `string \| null`, or `string[]` with `"multiple"`    | -          |
| `activation`            | `"manual" \| "automatic"`                            | `"manual"` |
| `expanded`              | `string[]`                                           | -          |
| `defaultExpanded`       | `string[]`                                           | `[]`       |
| `expandOnPress`         | `boolean`                                            | `true`     |
| `checkable`             | `boolean`                                            | `false`    |
| `checked`               | `string[]`                                           | -          |
| `defaultChecked`        | `string[]`                                           | `[]`       |
| `checkStrategy`         | `"leaf" \| "trunk" \| "branch" \| "independent"`     | `"leaf"`   |
| `current`               | `string \| null`                                     | -          |
| `lines`                 | `boolean`                                            | `false`    |
| `disabled`              | `boolean`                                            | `false`    |
| `focusableWhenDisabled` | `boolean`                                            | `true`     |
| `loadChildren`          | `(value, { signal }) => Promise<unknown> \| void`    | -          |
| `keepMounted`           | `boolean`                                            | `false`    |
| `hiddenUntilFound`      | `boolean`                                            | `false`    |
| `announcement`          | `(change: TreeAnnouncement) => string \| null`       | -          |
| `pendingAnnouncement`   | `string`                                             | -          |
| `controller`            | `TreeController`                                     | -          |
| `debug`                 | `boolean`                                            | `false`    |
| `class`                 | `string`                                             | -          |

`activation="automatic"` selects the row the arrow keys go to. `hiddenUntilFound` lets the find in page of the browser open a closed branch.

| Output                   | Type                                           |
| ------------------------ | ---------------------------------------------- |
| `(valueChange)`          | `string \| null`, or `string[]`                |
| `(expandedChange)`       | `string[]`                                     |
| `(checkedChange)`        | `string[]`                                     |
| `(beforeValueChange)`    | `{ value, reason, cancel() }`                  |
| `(beforeExpandedChange)` | `{ expanded, reason, cancel() }`               |
| `(beforeCheckedChange)`  | `{ checked, reason, cancel() }`                |
| `(action)`               | `{ value, source, event, waitUntil() }`        |
| `(highlight)`            | The row the keyboard moved the focus to        |

`(action)` runs when an item is pressed, or on Enter, also with `mode="none"`.

### TreeItems

Draws the rows of the tree, with their indicators, checkboxes and groups.

| Input   | Type             | Default               |
| ------- | ---------------- | --------------------- |
| `items` | `TreeItemData[]` | the items of the tree |
| `class` | `string`         | -                     |

Its `ng-template` gets the `TreeItemData` as `let-item`, and the state of the row as `let-state="state"`, with `expanded`, `selected`, `checked`, `branch`, `level`, `current`, `disabled`, `loading`, `failed` and `pending`.

### TreeItem

| Input      | Type      | Default  |
| ---------- | --------- | -------- |
| `value`    | `string`  | required |
| `branch`   | `boolean` | -        |
| `disabled` | `boolean` | `false`  |
| `label`    | `string`  | -        |
| `class`    | `string`  | -        |

Set `branch` on an item whose children load later. Typing matches the text of the row from its start, so write a badge or a count after the name. `label` stands in only while the `t0TreeItemLabel` is not in the page.

### TreeItemLabel

The row. It goes on a `span`, or on an `a` for a link. While the item is disabled, a link is not followed. A `routerLink` there has to be `null`. It takes a `class`.

### TreeItemIndicator

The chevron of a branch. Put an icon of your own inside it to replace the chevron, the spinner and the retry icon. It takes a `class`.

### TreeItemCheckbox

Shows whether the item is checked, in a tree with `checkable`. It takes a `class`.

### TreeGroup

Holds the items of a branch.

| Input              | Type      | Default              |
| ------------------ | --------- | -------------------- |
| `keepMounted`      | `boolean` | the one of the tree  |
| `hiddenUntilFound` | `boolean` | the one of the tree  |
| `class`            | `string`  | -                    |

### TreeHighlight

The background that glides to the selected row. Write it as the first child of the tree, on an empty `span`. It takes a `class`.
