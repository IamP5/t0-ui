---
title: Figma
description: t0-ui has no Figma file of its own. The community kits for shadcn/ui match its tokens and styles.
---

:::callout
**Note:** t0-ui does not publish a Figma file, and no Figma kit is made for it.
:::

t0-ui ports the components of shadcn/ui to Angular. The parts keep shadcn's class tokens, its theme tokens such as `primary` and `muted-foreground`, and its radius scale, so a design drawn with a shadcn/ui kit maps onto them part for part.

Two things differ from what a kit draws:

- The text colors of the built-in themes are raised to a contrast of 4.5:1, so `muted-foreground` is a little darker. See [Theming](/docs/theming).
- The names in your templates are the attribute selectors of the parts, such as `t0Button` and `t0Card`, not React components.

## Community Kits

The kits for shadcn/ui are listed, with their authors and licenses, on [the Figma page of shadcn/ui](https://ui.shadcn.com/docs/figma). They are made and maintained by the community, not by shadcn or by t0-ui.
