---
title: Skills
description: Give your AI assistant deep knowledge of t0-ui components, patterns, and best practices.
---

Skills give AI assistants like Claude Code project-aware context about t0-ui. When installed, your AI assistant knows how to set up an app, install components, compose their parts, and theme them with the correct Angular APIs.

For example, you can ask your AI assistant to:

- _"Add a login form with email and password fields."_
- _"Create a settings page with a form for updating profile information."_
- _"Build a dashboard with a sidebar, stats cards, and a data table."_
- _"Switch the theme to the blue accent."_

The skill is one `SKILL.md` file that the registry build generates from the source of t0-ui, so it names the parts and inputs of the components you install.

---

## Install

```bash
npx shadcn@4.24.1 add @t0/skill
```

This writes the skill to `.agents/skills/t0-ui/SKILL.md` in your project. If your agent reads skills from another folder, such as `.claude/skills`, link or copy the `t0-ui` folder there.

The registry also serves the same guide at `<registry-url>/llms.txt`, for an agent that reads a URL instead of a skill.

---

## What's Included

The skill provides your AI assistant with the following knowledge. It also lists every component with a table of its parts and the template of a demo that the docs app compiles, so the assistant can copy a working example.

### Project Context

Where the `init` item puts things: `components.json`, `src/styles.css`, the motion and typeset styles, and the `cn` and `override` helpers in `src/app/lib/utils.ts`. It also says where each component lands, `src/app/components/ui/<name>/<name>.ts`, and how to import it. The skill does not run a command to read your project.

### CLI Commands

The `npx shadcn@4.24.1 add` commands that set up an app and add components and themes, and a list of every item in the registry with its type and description.

### Theming and Customization

How the theme tokens, the theme items, the motion levels and the typeset classes work, and the rules for templates, popups and forms.

### Registry Authoring

The skill does not cover building a registry of your own. See the [Registry](/docs/registry) docs.

### MCP Server

The skill does not cover an MCP server, and t0-ui has not been tested with the shadcn MCP server.

---

## How It Works

1. **Project detection** — The skill's description tells the assistant to use it when the app has a `components.json` with the `@t0` registry, or when you mention t0-ui.
2. **Context injection** — The assistant loads `SKILL.md`, which names the registry URL it was built for.
3. **Pattern enforcement** — The assistant follows t0-ui's rules for templates, popups and forms, and the table of names that differ from shadcn/ui.
4. **Component discovery** — The assistant reads the table of parts and the example for each component, and the skill points it to ui-sdk's own docs in `node_modules/@ui-sdk/angular/docs/llms.txt` for behavior.

## Learn More

- [CLI](/docs/cli) — Full CLI command reference
- [Theming](/docs/theming) — CSS variables and customization
- [Registry](/docs/registry) — Building and publishing custom registries
- [Introduction](/docs) — What t0-ui is and how it is built
