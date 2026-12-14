---
title: Attachment
description: Displays a file or image attachment with media, metadata, upload state, and actions.
---

::preview name="attachment" style="rhea" previewClass="h-auto theme-blue bg-surface dark:bg-background"

The attachment parts display a file or image attachment, its media, name, and metadata, with optional actions and upload state. Use them for files and images in chat composers, message threads, and upload lists.

## Installation

:::code-tabs

:::tab value="cli" label="Command"

```bash
npx shadcn@4.24.1 add @t0/attachment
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
npx shadcn@4.24.1 add @t0/button @t0/progress
```

::step Copy and paste the following code into your project.

::source name="attachment" title="components/ui/attachment/attachment.ts"

::step Update the import paths to match your project setup.

:::

:::

:::

## Usage

```ts
import {
  Attachment,
  AttachmentAction,
  AttachmentActions,
  AttachmentContent,
  AttachmentDescription,
  AttachmentMedia,
  AttachmentTitle,
} from '@/components/ui/attachment/attachment';
```

```angular-html
<div t0Attachment>
  <div t0AttachmentMedia>
    <svg lucideFileText />
  </div>
  <div t0AttachmentContent>
    <span t0AttachmentTitle>sales-dashboard.pdf</span>
    <span t0AttachmentDescription>PDF · 2.4 MB</span>
  </div>
  <div t0AttachmentActions>
    <button t0AttachmentAction aria-label="Remove sales-dashboard.pdf">
      <svg lucideX />
    </button>
  </div>
</div>
```

## Composition

Use the following composition to build an attachment:

```text
t0Attachment
├── t0AttachmentMedia
├── t0AttachmentContent
│   ├── t0AttachmentTitle
│   └── t0AttachmentDescription
├── t0AttachmentActions
│   └── t0AttachmentAction
└── t0AttachmentTrigger
```

Use `t0AttachmentGroup` to lay out multiple attachments in a scrollable row:

```text
t0AttachmentGroup
├── t0Attachment
└── t0Attachment
```

## Features

- Icon and image media through `t0AttachmentMedia`
- Upload states: `idle`, `uploading`, `processing`, `error`, and `done` with built-in styling and a shimmer while in progress
- Three sizes and horizontal or vertical orientation
- A full-card `t0AttachmentTrigger` that opens a link or dialog while the actions stay independently clickable
- Scrollable, snapping `t0AttachmentGroup` with an edge fade
- Customizable styling through the `class` input on every part

## Image

Set `variant="image"` on `t0AttachmentMedia` and put an `<img>` inside it. Use `orientation="vertical"` to stack the media above the content.

::preview name="attachment-image" style="rhea" previewClass="h-auto theme-blue bg-surface dark:bg-background"

## States

Set `state` to reflect the upload lifecycle. `uploading` and `processing` shimmer the title, and `error` switches to a destructive treatment.

::preview name="attachment-states" style="rhea" previewClass="h-auto theme-blue bg-surface dark:bg-background"

## Sizes

Use `size` to switch between `default`, `sm`, and `xs`.

::preview name="attachment-sizes" style="rhea" previewClass="h-auto theme-blue bg-surface dark:bg-background"

## Group

Wrap attachments in `t0AttachmentGroup` to lay them out in a horizontally scrollable, snapping row with an edge fade.

::preview name="attachment-group" style="rhea" previewClass="h-auto theme-blue bg-surface dark:bg-background"

## Trigger

Add a `t0AttachmentTrigger` to make the whole card open a link or dialog. It fills the card behind the actions, so the actions stay clickable.

::preview name="attachment-trigger" style="rhea" previewClass="h-auto theme-blue bg-surface dark:bg-background"

The trigger is a button of its own, so it opens a dialog through the dialog's `open` input rather than as a `t0DialogTrigger`.

```angular-html showLineNumbers
<ng-container t0Dialog [(open)]="open">
  <div t0Attachment>
    <!-- media, content, actions -->
    <button
      t0AttachmentTrigger
      aria-label="Preview research-summary.pdf"
      aria-haspopup="dialog"
      (action)="open.set(true)"
    ></button>
  </div>
  <div t0DialogBackdrop></div>
  <div t0DialogContent><!-- ... --></div>
</ng-container>
```

## Accessibility

`t0AttachmentAction` and `t0AttachmentTrigger` are ui-sdk buttons on a `<button>` or an `<a href>` you write. Follow the guidance below so both are operable and announced.

### Label icon-only actions

`t0AttachmentAction` is usually icon-only, so give each one an `aria-label` describing the action and its target.

```angular-html showLineNumbers
<button t0AttachmentAction aria-label="Remove sales-dashboard.pdf">
  <svg lucideX />
</button>
```

### Label the trigger

`t0AttachmentTrigger` covers the card with no text of its own, so give it an `aria-label` for what activating it does.

```angular-html showLineNumbers
<a
  t0AttachmentTrigger
  [href]="url"
  target="_blank"
  rel="noreferrer"
  aria-label="Open workspace.png"
></a>
```

The trigger sits behind the actions in the stacking order, so a `t0AttachmentAction` and the `t0AttachmentTrigger` never trap each other — both remain separately focusable and clickable.

### Keyboard scrolling

A `t0AttachmentGroup` scrolls horizontally. When its attachments are interactive, with a trigger or actions, keyboard users reach off-screen items by tabbing to them. For a row of presentational attachments, make the group itself focusable and scrollable by adding `tabindex="0"`, `role="group"`, and an `aria-label`.

### Meaning beyond color

The `error` state uses a destructive color. Keep the failure reason in `t0AttachmentDescription` so the state is not conveyed by color alone.

## Upload

Put `t0AttachmentProgress` in the place of the description while a file uploads. It draws a bar and the percent in one line, so the attachment keeps its height when the upload is done. shadcn/ui has no such part.

::preview name="attachment-upload" style="rhea" previewClass="h-auto theme-blue bg-surface dark:bg-background"

```angular-html showLineNumbers
<div t0AttachmentContent>
  <span t0AttachmentTitle>{{ file.name }}</span>
  <div class="motion-swap w-full grid-cols-1 justify-items-stretch [--motion-swap-scale:1]">
    <div
      t0AttachmentProgress
      [value]="file.progress"
      [attr.aria-label]="'Upload of ' + file.name"
      [attr.inert]="file.done ? '' : null"
    ></div>
    <span t0AttachmentDescription [attr.inert]="file.done ? null : ''">{{ file.size }}</span>
  </div>
</div>
```

`motion-swap` fades the bar into the description. Set `done` a moment after the progress is 100, so a reader sees the bar fill. To swap them without a fade, write `@if` in its place.

`t0AttachmentProgress` is a `progressbar`, so give it an `aria-label` that names the file. A screen reader reads the percent when a reader moves to it. Say in a `role="status"` element when the upload is done.

Files enter and leave the list above through `presenceList` and `t0Presence` of `@t0/presence`, and `t0Flip` of `@t0/flip` moves the files below. Put all three on the row around the attachment, such as an `<li>`, because `t0Attachment` holds a color transition of its own. A row that leaves hands focus to the same button of the next row. See [Motion](/motion).

## API Reference

### Attachment

The `t0Attachment` directive goes on the `div` that holds the attachment. It sets `data-state`, `data-size` and `data-orientation`, which its parts style from.

| Input         | Type                                                         | Default        |
| ------------- | ------------------------------------------------------------ | -------------- |
| `state`       | `"idle" \| "uploading" \| "processing" \| "error" \| "done"` | `"done"`       |
| `size`        | `"default" \| "sm" \| "xs"`                                  | `"default"`    |
| `orientation` | `"horizontal" \| "vertical"`                                 | `"horizontal"` |
| `class`       | `ClassValue`                                                 | -              |

### AttachmentMedia

The `t0AttachmentMedia` directive holds an icon, a `t0Spinner` or an `<img>`. With `variant="image"` it crops the image to a square and dims it until the state is `idle` or `done`.

| Input     | Type                | Default  |
| --------- | ------------------- | -------- |
| `variant` | `"icon" \| "image"` | `"icon"` |
| `class`   | `ClassValue`        | -        |

### AttachmentContent

The `t0AttachmentContent` directive wraps the title and description. It takes a `class`.

### AttachmentTitle

The `t0AttachmentTitle` directive holds the attachment name. It shimmers while the attachment is `uploading` or `processing`. It takes a `class`.

### AttachmentDescription

The `t0AttachmentDescription` directive holds secondary metadata such as the file type, size, or upload status. It takes a `class`.

### AttachmentProgress

The `t0AttachmentProgress` component draws how far an upload is. It is a ui-sdk progress bar, so its element has `role="progressbar"` and `data-slot="progress"`. Leave it empty, and give it an `aria-label`. shadcn/ui has no such part.

| Input           | Type                                 | Default   |
| --------------- | ------------------------------------ | --------- |
| `value`         | `number \| null`                     | `null`    |
| `min`           | `number`                             | `0`       |
| `max`           | `number`                             | `100`     |
| `format`        | `Intl.NumberFormat` options, or a function of the value | a percent |
| `locale`        | `string`                             | the page's |
| `getValueLabel` | `(value, details) => string`         | -         |
| `class`         | `ClassValue`                         | -         |

### AttachmentActions

The `t0AttachmentActions` directive holds one or more actions, aligned to the end of the attachment and above its trigger. It takes a `class`.

### AttachmentAction

The `t0AttachmentAction` directive goes on a `<button>` or an `<a href>` inside `t0AttachmentActions`. It is a ui-sdk button that draws as a [Button](/docs/components/button), ghost and extra small unless told otherwise. Put `data-agent-confirm` on an action that removes a file, so an agent asks before it presses it.

| Input or output         | Type                                                                                 | Default     |
| ----------------------- | ------------------------------------------------------------------------------------ | ----------- |
| `variant`               | `"default" \| "outline" \| "ghost" \| "destructive" \| "secondary" \| "link"`        | `"ghost"`   |
| `size`                  | `"default" \| "xs" \| "sm" \| "lg" \| "icon" \| "icon-xs" \| "icon-sm" \| "icon-lg"` | `"icon-xs"` |
| `disabled`              | `boolean`                                                                            | `false`     |
| `focusableWhenDisabled` | `boolean`                                                                            | `false`     |
| `type`                  | `"button" \| "submit" \| "reset"`                                                    | `"button"`  |
| `pendingAnnouncement`   | `string`                                                                             | -           |
| `class`                 | `ClassValue`                                                                         | -           |
| `(action)`              | `{ event, source, waitUntil() }`                                                     | -           |

### AttachmentTrigger

The `t0AttachmentTrigger` directive goes last inside `t0Attachment`, on an empty `<button>`, or on an `<a href>` in place of upstream's `render`. It covers the card behind the actions, and an attachment with a trigger turns muted under the pointer.

| Input or output         | Type                              | Default    |
| ----------------------- | --------------------------------- | ---------- |
| `disabled`              | `boolean`                         | `false`    |
| `focusableWhenDisabled` | `boolean`                         | `false`    |
| `type`                  | `"button" \| "submit" \| "reset"` | `"button"` |
| `pendingAnnouncement`   | `string`                          | -          |
| `class`                 | `ClassValue`                      | -          |
| `(action)`              | `{ event, source, waitUntil() }`  | -          |

Both the action and the trigger carry `data-slot="button"`, which ui-sdk's button sets, where upstream's carry `data-slot="attachment-action"` and `data-slot="attachment-trigger"`.

### AttachmentGroup

The `t0AttachmentGroup` directive lays attachments out in a horizontally scrollable, snapping row that fades at its two ends. It takes a `class`.
