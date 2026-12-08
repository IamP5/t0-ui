---
title: Angular
description: Add RTL support to an Angular app that uses t0-ui.
---

:::callout
**Starting a new project?** Follow the [installation guide](/docs/installation) first, then come back to set the direction.
:::

:::steps

::step Set the direction

Add the `dir="rtl"` and `lang="ar"` attributes to the `html` tag in your `src/index.html`. Update `lang="ar"` to your target language.

```html title="src/index.html" showLineNumbers {2}
<!doctype html>
<html lang="ar" dir="rtl">
  <head>
    <meta charset="utf-8" />
    <title>My App</title>
    <base href="/" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
  </head>
  <body>
    <app-root></app-root>
  </body>
</html>
```

There is no provider to add. ui-sdk reads the direction from the page. To switch it while the app runs, set `document.documentElement.dir`. To make one part of a page right-to-left, set `dir="rtl"` on an element around it.

::step Add Font

For the best RTL experience, we recommend using fonts that have proper support for your target language. [Noto](https://fonts.google.com/noto) is a great font family for this and it pairs well with Inter and Geist.

Install the font using [Fontsource](https://fontsource.org/fonts/noto-sans-arabic):

```bash
npm install @fontsource-variable/noto-sans-arabic
```

Import the font in your `src/styles.css`, after Tailwind. Then change `--font-sans` in the `@theme inline` block that `init` wrote:

```css title="src/styles.css" showLineNumbers {3,6}
@import "@ui-sdk/core/layer.css";
@import "tailwindcss";
@import "@fontsource-variable/noto-sans-arabic";

@theme inline {
  --font-sans: "Noto Sans Arabic Variable", sans-serif;
}
```

For other languages, eg. Hebrew, you can use `@fontsource-variable/noto-sans-hebrew`.

::step Add Components

You are now ready to add components to your project.

```bash
npx shadcn@4.24.1 add @t0/item
```

Several parts still use physical classes such as `text-left` and `ml-auto`, which keep their side in RTL. Check the parts you add against the [known issues](/docs/rtl#known-issues).

:::
