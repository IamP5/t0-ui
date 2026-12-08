---
title: Typeset
description: A styling system for HTML and rendered markdown, from blog posts to streaming chat. One CSS file you own.
---

You render markdown and get back plain unstyled HTML: headings, paragraphs, lists, and tables. So you style the elements one by one: font sizes, line heights, spacing.

You do it for your blog. Then you do it again for the docs. Then again for the chat app. Every time you're fighting the same thing: sizing and spacing.

shadcn wrote **shadcn/typeset** to fix this, and t0-ui ships it as `typeset.css`. It's one CSS file that styles everything inside a `typeset` container. The file lives in your project, so you can change it directly when you need to.

A typeset is just a small preset class. You can have multiple typesets in your app, for different contexts. This is the `typeset-docs` class that the file ships:

```css
.typeset-docs {
  --typeset-font-body: var(--font-sans);
  --typeset-font-heading: var(--font-heading);
  --typeset-font-mono: var(--font-mono);
  --typeset-size: 15px;
  --typeset-leading: 1.75;
  --typeset-flow: 1.25em;
}
```

[Build your typeset](/typeset) on the typeset page.

---

## Principles

shadcn read a lot about type: scale ratios, tracking, kerning, optical sizing, measure, leading, the space above and below every element. Exposing all of it was too much. Nobody wants to set a dozen variables to make markdown look right.

So everything is condensed into three controls: size, leading, and flow. Everything else, heading sizes, list indents, the gap under a heading, the space around a rule, derives from them. Three controls. shadcn calls it rhythm.

---

## Features

- **It fits its container.** Put it in a chat bubble and it follows the smaller type around it. Put it in an article and it scales up with the page. On screens narrower than `48rem`, it gets a small bump for readability.
- **It uses your theme.** Colors, fonts, and radius come from the tokens in `src/styles.css`. Dark mode follows the same tokens.
- **It's easy to tune.** Three values control the base size, line height, and space between blocks. Change them in a preset and the whole document follows.
- **It works well with streaming.** When a new block arrives, Typeset doesn't make earlier blocks switch margins, borders, or styles.
- **It leaves the parts alone.** A registry part inside the container, anything with a `data-slot`, keeps its own styles.

---

## Building Your Typeset

Create your typeset on the [typeset page](/typeset). Start from the `docs`, `article` or `chat` preset, pick the size, the leading, the flow and the measure, and preview them on sample text.

The page gives you a `typeset-custom` class with your choices. Put it in your CSS after the import of `typeset.css`.

The `init` item already installs `typeset.css` and imports it. To add it to an app set up another way:

```bash
npx shadcn@4.24.1 add @t0/typeset
```

This writes `src/styles/typeset.css`. Import it after Tailwind:

```css title="src/styles.css"
@import "tailwindcss";
@import "./styles/typeset.css";
```

Then wrap your rendered markdown with `typeset` and your preset class:

```angular-html
<article class="typeset typeset-custom" [innerHTML]="html()"></article>
```

`typeset` turns the styles on. `typeset-custom` is the preset you built on the page.

---

## Custom Typesets

The file includes defaults, so you can use `typeset` by itself. Most of the reading rhythm comes from three values:

```css
.typeset {
  --typeset-font-body: inherit;
  --typeset-font-heading: var(--font-heading);
  --typeset-font-mono: var(--font-mono);

  --typeset-size: 1em; /* body font-size */
  --typeset-leading: 1.75; /* line-height */
  --typeset-flow: 1.25em; /* space between blocks */
}
```

- **`--typeset-size`** sets the base text size. `1em` follows the surrounding layout. On smaller screens, Typeset bumps it up a little.
- **`--typeset-leading`** sets the space between lines.
- **`--typeset-flow`** sets the space between blocks. Headings and other elements derive their spacing from it.

The font variables tell Typeset which families to use. Leave them alone and it follows your app. Colors and radius come from your theme too.

Typeset sets no maximum width unless you ask for one. `--typeset-measure` caps the line length: the measure control on the typeset page writes it into your class, and the `typeset-article` preset sets it to `33em`.

You can keep more than one preset in the same app. Here is a tighter one for chat and a roomier one for docs:

```css
.typeset-chat {
  --typeset-flow: 1em;
  --typeset-leading: 1.6;
}

.typeset-docs {
  --typeset-size: 15px;
  --typeset-flow: 1.5em;
}
```

```angular-html
<div class="typeset typeset-chat">{{ message() }}</div>
<article class="typeset typeset-docs" [innerHTML]="page()"></article>
```

For a one-off change, skip the preset and set a value on the container:

```angular-html
<article class="typeset [--typeset-flow:1.75em]">...</article>
```

---

## Custom Themes

A preset can change the whole feel of the content, not just the spacing. You can give readers a serif reading mode, a compact UI mode, or any other style that fits your product.

```css
/* Reading: serif, larger type, roomy rhythm. Load the font in your app. */
.typeset-reading {
  --typeset-font-body: "Lora Variable", ui-serif, Georgia, serif;
  --typeset-font-heading: var(--typeset-font-body);
  --typeset-size: 18px;
  --typeset-leading: 1.9;
  --typeset-flow: 2em;
}

/* Compact: sans, smaller type, tighter rhythm. */
.typeset-compact {
  --typeset-font-body: var(--font-sans);
  --typeset-font-heading: var(--font-sans);
  --typeset-size: 14px;
  --typeset-leading: 1.6;
  --typeset-flow: 1em;
}
```

---

## Accessibility and Dark Mode

For readers who prefer larger type and more space, create a roomier typeset and expose it as a setting:

```css
.typeset-large {
  --typeset-size: 16px;
  --typeset-leading: 2;
  --typeset-flow: 2em;
}
```

Dark mode already follows your theme colors. If the text feels a little tight on a dark surface, you can loosen the leading there:

```css
.dark .typeset {
  --typeset-leading: 1.9;
}
```

---

## Responsive Table

Tables stay real tables and wrap to fit. To scroll a wide one horizontally instead, wrap it in `typeset-scroll`:

```angular-html
<div class="typeset-scroll">
  <table>...</table>
</div>
```

Do this in the template that renders the table, or in the step that turns your markdown into HTML. It works for any wide block, not just tables.

---

## Overrides

Typeset lives in the `components` layer and wraps every selector in `:where()`. Tailwind utilities on an element win without `!important`:

```angular-html
<div class="typeset typeset-docs">
  <p class="text-lg">...</p>
</div>
```

Plain CSS can override Typeset with a normal selector too.

---

## Opting Out

To keep an element out of Typeset, add `not-typeset` or `data-not-typeset`:

```angular-html
<div class="typeset">
  <p>Styled prose.</p>
  <div class="not-typeset">Untouched markup.</div>
</div>
```

Both options cover the element and everything inside it. Another `typeset` container inside that subtree stays opted out too.

The registry parts need neither. Typeset skips anything with a `data-slot` and everything inside it, and only gives a part placed directly in the container the same space above as a paragraph.

---

## Streaming

Typeset is written so that adding a new block does not change the styles of the blocks already on screen.

- No forward-looking selectors. `:last-child`, `:has()`, and `:empty` are left out of layout rules because their matches can change as content is added.
- Spacing flows in one direction, using `margin-block-start` only. A new block adds its own space.
- Table separators live on the cells being added, so a new row does not restyle the row above it.

Text that is still streaming can grow and wrap normally. Typeset just avoids restyling the blocks that came before it.

---

## Prior Art

The `prose` class from `@tailwindcss/typography` is excellent at what it was built for: adding beautiful typographic defaults to plain HTML, including content rendered from Markdown or a CMS.

Typeset takes a different approach with container-aware sizing, app theme tokens, presets for different contexts, and streaming stability. Here's where they differ:

|              | @tailwindcss/typography                      | Typeset                                          |
| ------------ | -------------------------------------------- | ------------------------------------------------ |
| Sizing       | Fixed `rem` scale, `prose-sm` to `prose-2xl` | Relative to the container, any size              |
| Dark mode    | `prose-invert`, a second palette             | Your tokens flip, nothing to add                 |
| Theming      | Prose color variables; scale baked in        | Your theme tokens, plus font and rhythm controls |
| Overrides    | `prose-a:`, `prose-headings:` modifier API   | Plain utilities and CSS win                      |
| Streaming    | No append-stability contract                 | Designed for stable appends                      |
| Distribution | npm plugin, generated CSS                    | One CSS file you own                             |

Typeset borrows the two best ideas from the plugin: the zero-specificity `:where()` guard pattern, and the escape-hatch class (`not-typeset`, in the spirit of `not-prose`).
