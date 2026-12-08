---
title: Direction
description: Set the text direction for your application with the dir attribute.
---

The `dir` attribute, not a provider component, is used to set the text direction (`ltr` or `rtl`) for your application. This is essential for supporting right-to-left languages like Arabic, Hebrew, and Persian.

Here's a preview of the component in RTL mode. Use the language selector to switch the language. To see more examples, look for the RTL section on components pages.

::preview name="card-rtl" direction="rtl" previewClass="h-auto" hideCode

## Installation

There is nothing to install. t0-ui has no `direction` item, and ui-sdk reads the direction from the page, so no provider wraps your app. The [Angular RTL guide](/docs/rtl/angular) sets the direction and an RTL font for a new app.

## Usage

Set `dir` on the `html` tag in your `src/index.html`:

```html title="src/index.html" showLineNumbers {2}
<!doctype html>
<html lang="ar" dir="rtl">
  <body>
    <app-root></app-root>
  </body>
</html>
```

To make one part of a page right-to-left, set `dir` on an element around it. Bind it to switch the direction while the app runs:

```angular-html showLineNumbers
<div [attr.dir]="dir()">
  <!-- Your app content -->
</div>
```

Under that element, left and right arrow keys move the way the text reads, a popup with `side="start"` or `side="end"` opens on the side the text starts or ends on, and logical classes such as `ms-*` and `text-start` follow the direction. A popup stays where you write it in the DOM, so its content takes the direction of the elements around it. The [RTL guide](/docs/rtl) lists the parts that still use physical classes.

## useDirection

t0-ui has no `useDirection` hook and no injectable that holds the direction. The direction lives in the DOM. Read it from an element with `isRTL` from `@ui-sdk/core`, which returns whether the element's computed direction is right to left:

```ts showLineNumbers
import { Component, ElementRef, afterNextRender, inject, signal } from '@angular/core';
import { isRTL } from '@ui-sdk/core';

@Component({
  selector: 'app-my-component',
  template: `<div>Current direction: {{ direction() }}</div>`,
})
export class MyComponent {
  readonly #host = inject<ElementRef<HTMLElement>>(ElementRef);
  protected readonly direction = signal<'ltr' | 'rtl'>('ltr');

  constructor() {
    afterNextRender(() => this.direction.set(isRTL(this.#host.nativeElement) ? 'rtl' : 'ltr'));
  }
}
```

`isRTL` reads the direction when you call it and does not tell you when it changes. Call it where you need the answer, such as in a key handler, as ui-sdk's own parts do for the arrow keys.
