Use it for the controls of an editor, a canvas or a table, so that Tab passes them in one step. For the menus of an application use Menubar, and for two or three buttons that only look joined use Button Group.

Give `t0Toolbar` an `aria-label`, every icon button an `aria-label`, and every `t0ToolbarGroup` one too.

Pick the part by the control:

- A button: `t0ToolbarButton`, not `t0Button`. It is a small ghost button. Write `size="icon-sm"` for an icon alone.
- A link: `t0ToolbarLink` on an `a`. A text field: `t0ToolbarInput` on an `input`.
- A menu trigger or a select trigger: add `t0ToolbarItem` to it, as in `<button t0MenuTrigger t0ToolbarItem variant="ghost" size="sm">`. Never `t0ToolbarButton`, because both write classes. A tooltip trigger has no classes, so it takes `t0ToolbarButton`.
- A field that another part draws, such as `t0InputGroupInput`: add `t0ToolbarField`. Bind a field with `[formField]`, or with `[(ngModel)]` and `[disabled]`. Not with `[formControl]`, because the toolbar does not hear when it disables the field.
- `t0Toggle`, `t0ToggleGroup` and `t0SegmentedControl`: nothing. They join on their own. Write `size="sm"` on them so that they have the height of the buttons.

A control with none of these parts is a tab stop of its own and the arrow keys skip it.

In a toolbar with `orientation="vertical"`, set the same `orientation` on a toggle group inside. A disabled item stays in the arrow keys. `[focusableWhenDisabled]="false"` takes it out.

`class="rounded-none border-0 p-0 shadow-none"` takes off the frame. The bar does not wrap unless you add `flex-wrap`.
