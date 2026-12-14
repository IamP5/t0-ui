Use it to let people drop, paste or choose files. The parts are named as ui-sdk's `FileInput`. It holds the files and does not upload them.

Put a `t0FileInputTrigger` in every file input, with `variant` and `size` as on a button. It is the only way in for keyboard and screen reader users. Leave `t0FileInputDropzone` out when a button is enough.

The value is an array of `File`. Bind `[(value)]` and draw the list from `presenceList(files, (file) => file)`, so a removed file plays its exit. Track `row.item`, which is the file, and not its name. Pass `[present]="row.present" [presenceEnter]="row.added" (exited)="row.done()"` to `t0FileInputItem`.

The zone takes the parts of Empty inside it, such as `t0EmptyTitle`. An item takes the parts of Attachment: `t0AttachmentMedia`, `t0AttachmentContent` with a title and a description, and `t0AttachmentActions` around `t0FileInputItemRemove`. Do not wrap them in a `t0Attachment`, because the item is one. Set `state` on the item to `uploading`, `error` or `done`.

Give the list an `aria-label`. The remove button is named "Remove" and the name of the file, so it needs no label.

Set `accept`, `maxFiles` and `maxSize` in bytes, and show `(reject)` as text. The red border while dragging and the shake say nothing to a screen reader.

Use `formatFileSize` of `@ui-sdk/angular/file-input` for the size of a file.
