---
title: Introduction
description: t0-ui is a set of beautifully-designed, accessible Angular components and a code distribution platform. Built on ui-sdk and served in the shadcn registry format. Open Code.
---

**This is not a component library. It is how you build your component library.**

You know how most traditional component libraries work: you install a package from NPM, import the components, and use them in your app.

This approach works well until you need to customize a component to fit your design system or require one that isn't included in the library. **Often, you end up wrapping library components, writing workarounds to override styles, or mixing components from different libraries with incompatible APIs.**

This is what t0-ui aims to solve. It is built around the following principles:

- **Open Code:** The top layer of your component code is open for modification.
- **Composition:** Every component uses a common, composable interface, making them predictable.
- **Distribution:** A flat-file schema and command-line tool make it easy to distribute components.
- **Beautiful Defaults:** Carefully chosen default styles, so you get great design out-of-the-box.
- **AI-Ready:** Open code for LLMs to read, understand, and improve.

## Open Code

t0-ui hands you the actual component code. The shadcn CLI copies each component into your app, and from then on the file is yours. This means:

- **Full Transparency:** You see exactly how each component is built.
- **Easy Customization:** Modify any part of a component to fit your design and functionality requirements.
- **AI Integration:** Access to the code makes it straightforward for LLMs to read, understand, and even improve your components.

_In a typical library, if you need to change a button's behavior, you have to override styles or wrap the component. With t0-ui, you edit `button.ts` directly._

**How do I pull upstream updates in an Open Code approach?**

t0-ui follows a headless component architecture. [ui-sdk](https://ui-sdk.dev) supplies the behavior, the keyboard support and the ARIA attributes from the `@ui-sdk/angular` and `@ui-sdk/core` packages, so that layer receives fixes when you update those dependencies.

The topmost layer, the styled directive closest to your design system, is not coupled with the implementation of ui-sdk. It stays open for modification.

## Composition

Every component in t0-ui shares a common, composable interface. Each part is an Angular directive or component that you put on your own element, such as `<button t0Button>`, and each part keeps the name of the ui-sdk part it is built on.

_A shared, composable interface means it's predictable for both your team and LLMs. You are not learning different APIs for every new component._

## Distribution

t0-ui is also a code distribution system. It is served in the shadcn registry format, so the shadcn CLI installs it.

- **Schema:** A flat-file structure that defines the components, their dependencies, and properties. Each item is one JSON file under `/r/`, such as `/r/button.json`.
- **CLI:** The shadcn CLI installs an item and its dependencies with `npx shadcn@4.24.1 add @t0/button`. See the [CLI](/docs/cli) page.

_The registry is built from the source of this repo with `pnpm registry:build`, so the files you install are the files the docs render._

## Beautiful Defaults

t0-ui comes with a large collection of components that have carefully chosen default styles. They are designed to look good on their own and to work well together as a consistent system:

- **Good Out-of-the-Box:** Your UI has a clean and minimal look without extra work.
- **Unified Design:** Components naturally fit with one another. Each component is built to match the others, keeping your UI consistent.
- **Easily Customizable:** If you want to change something, it's simple to override and extend the defaults. [Create](/create) builds a theme from a base color, an accent, a radius, fonts, shadows, tracking and a motion level.

## AI-Ready

The design of t0-ui makes it easy for AI tools to work with your code. Its open code and consistent API allow AI models to read, understand, and even generate new components.

The registry serves a guide for agents at `<registry-url>/llms.txt`. It lists every component, its parts and an example, and the build generates it from the source. To install the same guide into your app as a skill, run:

```bash
npx shadcn@4.24.1 add @t0/skill
```

See [Skills](/docs/skills) for what the skill holds.
