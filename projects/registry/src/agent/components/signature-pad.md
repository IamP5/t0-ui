Use it where a person signs with a mouse, a finger or a pen, such as on an agreement or a delivery. It proves nothing about who signed. For a legal proof use a signing service.

Write `<div t0SignaturePad [(value)]="signature"><canvas t0SignaturePadCanvas></canvas><button t0SignaturePadClear>Clear</button></div>`. The canvas is needed. Write text in the Clear button, or an icon with `size="icon"` and an `aria-label`.

Always put a `t0Input` for a typed name beside the pad, and accept either of the two. A drawn signature has no form for a keyboard or a screen reader. Never make the pad alone required.

Name the canvas with `t0FieldLabel` in a `t0Field`, or with `aria-label` on the canvas. Without one it is called "Signature", so two pads on a page each need a name.

The value is `{ width, height, strokes }`, or `null` while the pad is empty. Save it as JSON, and show it again with `readOnly` and `[value]`. With `[value]` and `(valueChange)` in place of `[(value)]`, set the value in the handler before you save it: a stroke whose value does not come within a second leaves the pad. Do not read pixels from the canvas, because its ink has the color of the theme. Call `pad.toDataURL()` of `#pad="t0SignaturePad"` in the browser, which draws black ink and returns `''` for an empty pad. Pass `{ background: 'white', trim: true }` for an image that is put in a document.

Size the pad with a class on the canvas, such as `aspect-[3/1]` or `aspect-auto h-40`, and never with its `width` and `height` attributes. Color the ink with a text color on the canvas.

It has no `name` and sends nothing with a native form. Bind `[formField]`, or send the value yourself.

An agent can call `undo` and `clear`. It cannot sign, and the snapshot does not show the signature. Let it fill in the typed name, or ask the person to sign.
