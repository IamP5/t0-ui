Use it to show two versions of one picture in the same frame, such as before and after an edit. The two images need the same shape, or a class such as `aspect-video` on the frame, which crops both.

Write the before image, the after image and the handle, in that order. Give each `img` its own `alt`, and the handle an `aria-label` that says what is compared. An agent finds the slider by that name and moves it with `setValue` and a number.

Set `[defaultValue]="50"`. Without a value the handle starts at 0, which shows the after image alone. The value is the share of the before image, from the start edge. With `orientation="vertical"` the before image is at the top and the value counts from the bottom, so at 0 the frame shows the before image alone.

To label an image, put `t0ImageCompareBefore` or `t0ImageCompareAfter` on a `div` that holds the `img` with `class="size-full object-cover"` and the label. Nothing inside the images takes a press, so put no link or button there.

Do not add a transition to the images or the handle. The handle follows a drag and glides to a press on its own. `before:bg-*` on the handle colors the line.

`[(value)]` needs a `signal<number | number[]>`, as `t0Slider` does.
