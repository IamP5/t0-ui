Use it for items inside items that a person opens and closes, such as files in folders, pages in a guide or groups of permissions. For one level of sections that open use Accordion, and for the main navigation of an app use Sidebar.

Give `t0Tree` an `aria-label`. Pass the data as `items`, a list of `{ value, label, children?, disabled?, href? }`, or pass `paths` for files. Then write one `<div t0TreeItems></div>` inside it, which draws every row. Do not write a `t0TreeItem` for each item by hand when you have the data. Each `value` is unique in the whole tree.

Write `<span t0TreeHighlight></span>` as the first child for a background that glides to the selected row. Leave it out with `mode="multiple"`.

To draw an icon in each row, put `<ng-template let-item let-state="state">` inside `t0TreeItems`, with the icon and a `<span>{{ item.label }}</span>` as the last element. It replaces what follows the chevron and the checkbox, not the row.

`[(value)]` is the selected value, `[(expanded)]` the open branches and `[(checked)]` the checked leaves. They do not depend on each other. Open the branches around the selected item with `defaultExpanded`, because `defaultValue` alone does not open them. `current` does.

For checkboxes set `checkable`, and `mode="none"` when nothing else is selected. A press on the row of a leaf then checks nothing, so toggle the value in `[(checked)]` from `(action)`. For links give the items an `href`, set `mode="none"` and set `current` to the open page. The browser follows such an `href` with a page load. For the Angular router write the rows by hand, with `<a t0TreeItemLabel [routerLink]="item.disabled ? null : item.href">`. For children that load give the branch `children: []` and set `loadChildren` to a function that adds them to your items and returns a promise. Show a message in the row while `state.failed` is true.

In rows written by hand, a `t0TreeItemLabel` holds the content of the row and the `t0TreeGroup` comes after it, not inside it. Give each label a `t0TreeItemIndicator`, also on a leaf, where it is an empty place. Write a badge or a count after the name, because typing matches the text of the row from its start.

Change the indent with `class="[--tree-indent:--spacing(6)]"` on the tree. `lines` draws a line beside the children of each open branch.
