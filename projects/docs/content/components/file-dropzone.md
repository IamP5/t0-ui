---
title: File Dropzone
description: A place to drop, paste or choose files, with the list of the files it holds.
---

::preview name="file-dropzone" previewClass="h-[450px]"

## Installation

:::code-tabs

:::tab value="cli" label="Command"

```bash
npx shadcn@4.24.1 add @t0/file-dropzone
```

:::

:::tab value="manual" label="Manual"

:::steps

::step Install the following dependencies:

```bash
npm install @ui-sdk/angular@0.1.0-beta.25 @ui-sdk/core@0.1.0-beta.25 clsx tailwind-merge
```

::step Install the required t0-ui dependencies:

```bash
npx shadcn@4.24.1 add @t0/attachment @t0/button @t0/form-touch @t0/presence
```

::step Copy and paste the following code into your project.

::source name="file-dropzone" title="components/ui/file-dropzone/file-dropzone.ts"

::step Update the import paths to match your project setup.

:::

:::

:::

## Usage

```ts
import { AttachmentActions, AttachmentContent, AttachmentTitle } from '@/components/ui/attachment/attachment';
import {
  FileInput,
  FileInputDropzone,
  FileInputDropzoneIcon,
  FileInputItem,
  FileInputItemRemove,
  FileInputList,
  FileInputTrigger,
} from '@/components/ui/file-dropzone/file-dropzone';
import { presenceList } from '@/lib/presence';

readonly files = signal<File[]>([]);
readonly rows = presenceList(this.files, (file) => file);
```

```angular-html
<div t0FileInput multiple [(value)]="files">
  <div t0FileInputDropzone>
    <div t0FileInputDropzoneIcon><svg lucideUpload /></div>
    <button t0FileInputTrigger variant="outline" size="sm">Choose files</button>
  </div>
  <ul t0FileInputList aria-label="Files">
    @for (row of rows(); track row.item) {
      <li t0FileInputItem [file]="row.item" [present]="row.present" [presenceEnter]="row.added" (exited)="row.done()">
        <div t0AttachmentContent><span t0AttachmentTitle>{{ row.item.name }}</span></div>
        <div t0AttachmentActions><button t0FileInputItemRemove><svg lucideX /></button></div>
      </li>
    }
  </ul>
</div>
```

The value is an array of `File`. `presenceList` keeps a removed file in the list until its exit is over. Give it the file itself as the key, because two files can have one name.

Files come in by a drop, by a paste while focus is inside the zone, and from the picker that the trigger opens. The trigger is how keyboard and screen reader users choose a file, so keep one in every file input.

The list is one tab stop. The arrow keys, Home and End move between the files, and Delete or Backspace removes the one with focus.

## Composition

Use the following composition to build a file dropzone:

```text
t0FileInput
├── t0FileInputDropzone
│   ├── t0FileInputDropzoneIcon
│   └── t0FileInputTrigger
└── t0FileInputList
    └── t0FileInputItem
        ├── t0AttachmentMedia
        ├── t0AttachmentContent
        └── t0AttachmentActions
            └── t0FileInputItemRemove
```

The zone has the look of an [Empty](/docs/components/empty) state, so `t0EmptyHeader`, `t0EmptyTitle` and `t0EmptyDescription` fit inside it. A file is an [Attachment](/docs/components/attachment), so the parts of one fit inside it.

While files are over the zone its border and background change and the icon rises. The border is red when it will not take their type, and the zone shakes when it refuses a file. A file opens its row as it comes and closes it as it leaves. With reduced motion only the color and the opacity change.

## Limits

Use `accept`, `maxFiles` and `maxSize` to say what the field takes. A file that fails a check never joins the value. `(reject)` gives each one with its `reasons`, so you can say why.

::preview name="file-dropzone-limits" previewClass="h-96"

## Upload State

Set `state` on an item to show how its upload goes. The component does not upload files. The [Spinner](/docs/components/spinner) of a file that uploads still turns with reduced motion, because it says that work goes on. It stands still at the motion level `none`.

::preview name="file-dropzone-upload"

## Button

Leave the zone out for a button that opens the picker. Without `multiple`, a new file replaces the one before.

::preview name="file-dropzone-button"

## Disabled

A disabled field takes no drops and no pastes, and its trigger cannot be focused.

::preview name="file-dropzone-disabled" previewClass="h-96"

## API Reference

### FileInput

The `t0FileInput` directive goes on any element and wraps the ui-sdk file input.

| Input          | Type                                                  | Default |
| -------------- | ----------------------------------------------------- | ------- |
| `value`        | `File[]`                                              | -       |
| `defaultValue` | `File[]`                                              | `[]`    |
| `accept`       | `string \| string[]`                                  | -       |
| `multiple`     | `boolean`                                             | `false` |
| `maxFiles`     | `number`                                              | -       |
| `maxSize`      | `number`                                              | -       |
| `minSize`      | `number`                                              | -       |
| `validate`     | `(file, accepted) => string \| void`                  | -       |
| `directory`    | `boolean`                                             | `false` |
| `capture`      | `"user" \| "environment" \| boolean`                  | -       |
| `name`         | `string`                                              | -       |
| `form`         | `string`                                              | -       |
| `required`     | `boolean`                                             | `false` |
| `disabled`     | `boolean`                                             | `false` |
| `announcement` | `(details) => string \| null`                         | -       |
| `controller`   | `FileInputController`                                 | -       |
| `debug`        | `boolean`                                             | `false` |
| `class`        | `string`                                              | -       |

`maxSize` and `minSize` are in bytes, for one file. `name` submits the files with a native form.

| Output                | Type                            |
| --------------------- | ------------------------------- |
| `(valueChange)`       | `File[]`                        |
| `(beforeValueChange)` | `{ value, reason, cancel() }`   |
| `(reject)`            | `{ value: { file, reasons }[] }` |
| `(touch)`             | `void`                          |

The reasons are `file-type`, `file-too-large`, `file-too-small`, `too-many-files`, and what your `validate` returns. `(touch)` emits when focus leaves the field.

### FileInputDropzone

The `t0FileInputDropzone` directive goes on any element inside a `t0FileInput`.

| Input         | Type                                                   | Default |
| ------------- | ------------------------------------------------------ | ------- |
| `target`      | `"document"`                                           | -       |
| `pasteTarget` | `"document" \| string \| Element \| () => Element`     | -       |
| `class`       | `string`                                               | -       |

`target="document"` takes files dropped anywhere on the page.

### FileInputDropzoneIcon

The `t0FileInputDropzoneIcon` directive goes on an element around an icon inside the zone. It is hidden from assistive technology.

| Input   | Type     | Default |
| ------- | -------- | ------- |
| `class` | `string` | -       |

### FileInputTrigger

The `t0FileInputTrigger` directive goes on a `button` and opens the picker. `variant` and `size` give it the look of a [Button](/docs/components/button).

| Input     | Type            | Default |
| --------- | --------------- | ------- |
| `variant` | `ButtonVariant` | -       |
| `size`    | `ButtonSize`    | -       |
| `class`   | `string`        | -       |

### FileInputList

The `t0FileInputList` directive goes on a `ul`. Give it an `aria-label`. An empty list takes no space.

| Input   | Type     | Default |
| ------- | -------- | ------- |
| `class` | `string` | -       |

### FileInputItem

The `t0FileInputItem` component goes on an `li` inside the list.

| Input           | Type                                                         | Default     |
| --------------- | ------------------------------------------------------------ | ----------- |
| `file`          | `File`                                                       | required    |
| `state`         | `"idle" \| "uploading" \| "processing" \| "error" \| "done"` | `"done"`    |
| `size`          | `"default" \| "sm" \| "xs"`                                  | `"default"` |
| `present`       | `boolean`                                                    | `true`      |
| `presenceEnter` | `boolean`                                                    | `true`      |
| `class`         | `string`                                                     | -           |

`(exited)` emits when the exit of a file that is no longer `present` is over. `class` goes on the attachment inside the row.

### FileInputItemRemove

The `t0FileInputItemRemove` directive goes on a `button` inside an item. Its name is "Remove" and the name of the file, unless you set `aria-label`. It is out of the tab order, because Delete removes the file with focus.

| Input   | Type         | Default     |
| ------- | ------------ | ----------- |
| `file`  | `File`       | -           |
| `size`  | `ButtonSize` | `"icon-xs"` |
| `class` | `string`     | -           |
