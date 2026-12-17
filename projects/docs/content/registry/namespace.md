---
title: Namespaces
description: Configure and use multiple resource registries with namespace support.
---

Namespaced registries let you configure multiple resource sources in one project. This means you can install components, libraries, utilities, AI prompts, configuration files, and other resources from various registries, whether they're public, third-party, or your own custom private libraries. t0 is installed this way, as the `@t0` namespace.

## Table of Contents

- [Overview](#overview)
- [Decentralized Namespace System](#decentralized-namespace-system)
- [Getting Started](#getting-started)
- [Registry Naming Convention](#registry-naming-convention)
- [Configuration](#configuration)
- [Authentication & Security](#authentication-security)
- [Dependency Resolution](#dependency-resolution)
- [Versioning](#versioning)
- [CLI Commands](#cli-commands)
- [Error Handling](#error-handling)
- [Creating Your Own Registry](#creating-your-own-registry)
- [Technical Details](#technical-details)
- [Best Practices](#best-practices)
- [Troubleshooting](#troubleshooting)

---

## Overview

Registry namespaces are prefixed with `@` and provide a way to organize and reference resources from different sources. Resources can be any type of content: components, libraries, utilities, hooks, AI prompts, configuration files, themes, and more. For example:

- `@t0/button` - an Angular component from the t0 registry
- `@t0/theme-blue` - a theme from the t0 registry
- `@t0/skill` - an agent skill file from the t0 registry
- `@acme/auth-utils` - authentication utilities from your company's private registry

---

## Decentralized Namespace System

The namespace system is decentralized. shadcn keeps an open source registry index for public namespaces, but you are free to create and use any namespace you want. `@t0` is in that index, for the public registry at `https://t0-ui.dev`. The `init` item still writes the URL template of your style into `components.json`, and an entry there takes precedence over the index.

This decentralized approach gives you complete flexibility to organize your resources however makes sense for your organization.

You can use several registries side by side:

```json title="components.json" showLineNumbers
{
  "registries": {
    "@t0": "<registry-url>/r/styles/{style}/{name}.json",
    "@acme-ui": "https://registry.acme.com/ui/{name}.json",
    "@acme-internal": {
      "url": "https://internal.acme.com/registry/{name}.json",
      "headers": {
        "Authorization": "Bearer ${INTERNAL_TOKEN}"
      }
    }
  }
}
```

This allows you to:

- **Organize by type**: Separate UI components, documentation, AI resources, etc.
- **Organize by team**: Different teams can maintain their own registries
- **Organize by visibility**: Public vs. private resources
- **Organize by version**: Stable vs. experimental registries
- **No naming conflicts**: Since there's no central authority, you don't need to worry about namespace collisions

### Examples of Multi-Registry Setups

#### By Resource Type

```json title="components.json" showLineNumbers
{
  "registries": {
    "@t0": "<registry-url>/r/styles/{style}/{name}.json",
    "@hooks": "https://cdn.company.com/hooks/{name}.json",
    "@prompts": "https://cdn.company.com/ai-prompts/{name}.json"
  }
}
```

#### By Team or Department

```json title="components.json" showLineNumbers
{
  "registries": {
    "@design": "https://design.company.com/registry/{name}.json",
    "@engineering": "https://eng.company.com/registry/{name}.json"
  }
}
```

#### By Stability

```json title="components.json" showLineNumbers
{
  "registries": {
    "@stable": "https://registry.company.com/stable/{name}.json",
    "@experimental": "https://registry.company.com/experimental/{name}.json"
  }
}
```

---

## Getting Started

### Installing Resources

Once configured, you can install resources using the namespace syntax:

```bash
npx shadcn@4.24.1 add @t0/button
```

or multiple resources at once:

```bash
npx shadcn@4.24.1 add @t0/button @t0/card @t0/theme-blue
```

### Quick Configuration

The [`init` item](/docs/installation/angular) adds `@t0` to your `components.json`:

```json title="components.json"
{
  "registries": {
    "@t0": "<registry-url>/r/styles/{style}/{name}.json"
  }
}
```

In a project that already has a `components.json`, add it with the CLI instead:

```bash
npx shadcn@4.24.1 registry add @t0=<registry-url>/r/styles/{style}/{name}.json
```

Then start installing:

```bash
npx shadcn@4.24.1 add @t0/button
```

---

## Registry Naming Convention

Registry names must follow these rules:

- Start with `@` symbol
- Contain only letters, numbers, hyphens, and underscores, and start and end with a letter or a number
- Examples of valid names: `@t0`, `@acme-ui`, `@my_company`

The pattern for referencing resources is: `@namespace/resource-name`

`registry add` accepts a name such as `@a.b` or `@-acme`, but `add` and `view` then do not read it as a namespace, and look for the item in shadcn's own registry.

---

## GitHub and Namespaces

The CLI can also install from a public GitHub repository by its address, such as `acme/ui/button`, without any entry in `components.json`. That needs a `registry.json` committed at the root of the repository. t0 generates its `registry.json` at build time and does not commit it, so t0 is only installed through its namespace or its item URLs.

Use a namespace when you want a stable alias, custom hosting, authentication, request headers, query parameters or private registry support.

```bash
npx shadcn@4.24.1 add @t0/button
```

---

## Configuration

Namespaced registries are configured in your `components.json` file under the `registries` field.

### Basic Configuration

The simplest way to configure a registry is with a URL template string:

```json title="components.json"
{
  "registries": {
    "@t0": "<registry-url>/r/styles/{style}/{name}.json",
    "@acme": "https://registry.acme.com/resources/{name}.json"
  }
}
```

> **Note:** The `{name}` placeholder in the URL is replaced with the resource name when you run `npx shadcn@4.24.1 add @namespace/resource-name`. For example, `@t0/button` becomes `<registry-url>/r/styles/ui-sdk-rhea/button.json`. See [URL Pattern System](#url-pattern-system) for more details.

### Advanced Configuration

For registries that require authentication or additional parameters, use the object format:

```json title="components.json"
{
  "registries": {
    "@private": {
      "url": "https://api.company.com/registry/{name}.json",
      "headers": {
        "Authorization": "Bearer ${REGISTRY_TOKEN}",
        "X-API-Key": "${API_KEY}"
      },
      "params": {
        "version": "latest",
        "format": "json"
      }
    }
  }
}
```

> **Note:** Environment variables in the format `${VAR_NAME}` are expanded from your environment. This works in URLs, headers, and params. The CLI also reads `.env` and `.env.local` in the project. See [Authentication & Security](#authentication-security) for more details on using environment variables.

The t0 registry is public, so `@t0` needs neither.

---

### URL Pattern System

Registry URLs support the following placeholders:

### `{name}` Placeholder (required)

The `{name}` placeholder is replaced with the resource name:

```json title="components.json" showLineNumbers
{
  "registries": {
    "@t0": "<registry-url>/r/styles/{style}/{name}.json"
  }
}
```

When installing `@t0/button`, the URL becomes: `<registry-url>/r/styles/ui-sdk-rhea/button.json`
When installing `@t0/theme-blue`, the URL becomes: `<registry-url>/r/styles/ui-sdk-rhea/theme-blue.json`

### `{style}` Placeholder (optional)

The `{style}` placeholder is replaced with the `style` from `components.json`:

```json
{
  "registries": {
    "@themes": "https://registry.example.com/{style}/{name}.json"
  }
}
```

The `init` item sets `style` to `ui-sdk-rhea`, so installing `@themes/card` resolves to: `https://registry.example.com/ui-sdk-rhea/card.json`

The style placeholder is optional. Use it to serve a different version of a resource for each style. t0 does: `@t0` is `<registry-url>/r/styles/{style}/{name}.json`.

---

## Authentication & Security

### Environment Variables

Use environment variables to securely store credentials:

```json title="components.json"
{
  "registries": {
    "@private": {
      "url": "https://api.company.com/registry/{name}.json",
      "headers": {
        "Authorization": "Bearer ${REGISTRY_TOKEN}"
      }
    }
  }
}
```

Then set the environment variable:

```bash title=".env.local"
REGISTRY_TOKEN=your_secret_token_here
```

### Authentication Methods

#### Bearer Token (OAuth 2.0)

```json title="components.json" showLineNumbers
{
  "registries": {
    "@private": {
      "url": "https://registry.company.com/{name}.json",
      "headers": {
        "Authorization": "Bearer ${REGISTRY_TOKEN}"
      }
    }
  }
}
```

#### API Key in Headers

```json title="components.json" showLineNumbers
{
  "registries": {
    "@private": {
      "url": "https://api.company.com/registry/{name}.json",
      "headers": {
        "X-API-Key": "${API_KEY}"
      }
    }
  }
}
```

#### Basic Authentication

```json title="components.json" showLineNumbers
{
  "registries": {
    "@internal": {
      "url": "https://registry.company.com/{name}.json",
      "headers": {
        "Authorization": "Basic ${BASE64_CREDENTIALS}"
      }
    }
  }
}
```

#### Query Parameter Authentication

```json title="components.json" showLineNumbers
{
  "registries": {
    "@secure": {
      "url": "https://registry.example.com/{name}.json",
      "params": {
        "api_key": "${API_KEY}"
      }
    }
  }
}
```

#### Multiple Authentication Methods

Some registries require multiple authentication methods:

```json title="components.json" showLineNumbers
{
  "registries": {
    "@enterprise": {
      "url": "https://api.enterprise.com/v2/registry/{name}.json",
      "headers": {
        "Authorization": "Bearer ${ACCESS_TOKEN}",
        "X-API-Key": "${API_KEY}"
      },
      "params": {
        "version": "latest"
      }
    }
  }
}
```

### Security Considerations

When working with namespaced registries, especially third-party or public ones, check what you install. Here is what the CLI does and what is left to you.

### Resource Validation

The CLI validates every item it fetches against the registry item schema before it installs anything. An item that does not match fails with `Failed to parse registry item` and the field that is wrong. This ensures:

- **Structure validation**: Resources must conform to the expected JSON schema
- **Type safety**: Resource types are validated (`registry:ui`, `registry:lib`, etc.)
- **No code execution by the CLI**: Resources are data files that the CLI writes into your project

### Environment Variable Security

The CLI expands environment variables when it sends a request and does not write their values to `components.json`. Keep the values out of version control:

```json title="components.json" showLineNumbers
{
  "registries": {
    "@private": {
      "url": "https://api.company.com/registry/{name}.json",
      "headers": {
        "Authorization": "Bearer ${PRIVATE_REGISTRY_TOKEN}"
      }
    }
  }
}
```

Never commit actual tokens to version control. Use `.env.local`:

```bash title=".env.local"
PRIVATE_REGISTRY_TOKEN=actual_token_here
```

### HTTPS Enforcement

Use HTTPS for every registry that is not on your own machine:

- **Encrypted transport**: Prevents man-in-the-middle attacks
- **Certificate validation**: Ensures you're connecting to the legitimate registry
- **Credential protection**: Headers and tokens are encrypted in transit

The CLI does not enforce it. It fetches `http://` URLs too, which is how `http://localhost:4200` works while you develop.

### Content Security

Resources from registries are treated as data:

1. **JSON parsing only**: Resources must be valid JSON
2. **Schema validation**: Must match the registry item schema
3. **Target paths**: Files are written to their `target`, or to the folders `components.json` names
4. **No script execution**: The CLI does not run code from registry resources

The files it writes are code, and your app runs them. Read them before you ship them.

### Registry Trust Model

The namespace system operates on a trust model:

- **You trust what you install**: Only add registries you trust to your configuration
- **Explicit configuration**: Registries must be explicitly configured in `components.json`
- **Dependency transparency**: All dependencies are clearly listed in registry items

### Best Practices for Registry Operators

If you're running your own registry:

1. **Use HTTPS always**: Never serve a public registry over HTTP
2. **Implement authentication**: Require API keys or tokens for private registries
3. **Rate limiting**: Protect your registry from abuse
4. **Content validation**: Validate resources before serving them. `pnpm registry:build` runs `shadcn registry validate` on t0's `registry.json` before it builds.

### Inspecting Resources Before Installation

You can see the payload of a registry item before you install it:

```bash
npx shadcn@4.24.1 view @t0/button
```

This will output the payload of the registry item to the console. `add --dry-run` lists the files and dependencies it would add, and `add --view <path>` prints one of the files.

---

## Dependency Resolution

### Basic Dependency Resolution

Resources can have dependencies across different registries. Every t0 item lists its dependencies as item URLs, so they resolve whether or not `@t0` is configured:

```json title="registry-item.json" showLineNumbers
{
  "name": "tooltip-example",
  "type": "registry:example",
  "registryDependencies": [
    "<registry-url>/r/button.json",
    "<registry-url>/r/example.json",
    "<registry-url>/r/tooltip.json"
  ]
}
```

The CLI resolves and installs all dependencies from their respective registries.

### Advanced Dependency Resolution

Understanding how dependencies are resolved is useful if you're developing registries or need to customize third-party resources.

### How Resolution Works

When you run `npx shadcn@4.24.1 add @namespace/resource`, the CLI:

1. **Fetches the main resource** from the specified registry
2. **Recursively resolves dependencies** from their respective registries
3. **Installs dependencies first**, then the resources that use them
4. **Deduplicates files** based on target paths (last one wins)
5. **Merges configurations** (`cssVars`, `css`, `envVars`)

So when two items write the same target, the item resolved last wins.

### Overriding Third-Party Resources

You can use that to override a third-party resource: list it under `registryDependencies` of your own item, and write your own files or values after it.

#### Example: Customizing a Third-Party Button

Say you want your own button in place of t0's.

**1. Original button** (`@t0/button`): installs `button.ts` at the target `@ui/button/button.ts`.

**2. Create your custom override** (`@my-company/custom-button`):

```json title="custom-button.json" showLineNumbers
{
  "$schema": "https://ui.shadcn.com/schema/registry-item.json",
  "name": "custom-button",
  "type": "registry:ui",
  "registryDependencies": ["@t0/button"],
  "files": [
    {
      "path": "button.ts",
      "type": "registry:ui",
      "target": "@ui/button/button.ts",
      "content": "..."
    }
  ]
}
```

**3. Install your custom version**:

```bash
npx shadcn@4.24.1 add @my-company/custom-button
```

This resolves `@t0/button` with its dependencies, then writes your `button.ts` in place of t0's.

### Advanced Override Patterns

#### Extending Without Replacing

Keep the original and add a file next to it, with a target of its own:

```json title="extended-card.json" showLineNumbers
{
  "name": "extended-card",
  "type": "registry:ui",
  "registryDependencies": ["@t0/card"],
  "files": [
    {
      "path": "card-extended.ts",
      "type": "registry:ui",
      "target": "@ui/card/card-extended.ts",
      "content": "..."
    }
  ]
}
```

This installs t0's card and then adds your extensions in `card/card-extended.ts`.

#### Partial Override (Multi-file Resources)

Override only some files of an item with several, such as a block. List the block, then write the files you change with the same targets:

```json title="custom-preview.json" showLineNumbers
{
  "name": "custom-preview",
  "type": "registry:block",
  "registryDependencies": ["@t0/preview-02"],
  "files": [
    {
      "path": "album-card.ts",
      "type": "registry:block",
      "target": "@components/preview-02/cards/album-card.ts",
      "content": "..."
    }
  ]
}
```

### Resolution Order Example

When you install an item that depends on several others:

```json title="dashboard.json" showLineNumbers
{
  "name": "dashboard",
  "registryDependencies": ["@t0/card", "@t0/chart", "@custom/card"]
}
```

Resolution order:

1. `@t0/card` - installs to `components/ui/card/card.ts`
2. `@t0/chart` - installs to `components/ui/chart/chart.ts`
3. `@custom/card` - overwrites `components/ui/card/card.ts` (if same target)

### Key Resolution Features

1. **Source Tracking**: Each resource knows which registry it came from, avoiding naming conflicts
2. **Circular Dependency Prevention**: Two items that depend on each other install once each
3. **Smart Installation Order**: Dependencies are installed first, then the resources that use them

---

## Versioning

You can version registry resources with query parameters. t0 does not: each build serves one version of every item, the one in the repo.

### Basic Version Parameter

```json title="components.json" showLineNumbers
{
  "registries": {
    "@versioned": {
      "url": "https://registry.example.com/{name}",
      "params": {
        "version": "v2"
      }
    }
  }
}
```

This resolves `@versioned/button` to: `https://registry.example.com/button?version=v2`

### Dynamic Version Selection

Use environment variables to control versions across your project:

```json title="components.json" showLineNumbers
{
  "registries": {
    "@stable": {
      "url": "https://registry.company.com/{name}",
      "params": {
        "version": "${REGISTRY_VERSION}"
      }
    }
  }
}
```

This allows you to:

- Set `REGISTRY_VERSION=v1.2.3` in production
- Override per environment (dev, staging, prod)

### Semantic Versioning

A registry server can read any parameter, such as a semver range:

```json title="components.json" showLineNumbers
{
  "registries": {
    "@npm-style": {
      "url": "https://registry.example.com/{name}",
      "params": {
        "semver": "^2.0.0"
      }
    }
  }
}
```

The CLI only sends the parameter. Matching the range is up to the server.

### Version Resolution Best Practices

1. **Use environment variables** for version control across environments
2. **Set every variable you use**. Shell defaults such as `${VAR:-default}` are not expanded: version 4.24.1 of the CLI sends that text as it is
3. **Document version schemes** clearly for registry users
4. **Support version pinning** for reproducible builds
5. **Cache versioned resources** appropriately with proper cache headers

---

## CLI Commands

The shadcn CLI provides several commands for working with namespaced registries:

### Adding Resources

Install resources from any configured registry:

```bash
# Install from a specific registry
npx shadcn@4.24.1 add @t0/button

# Install multiple resources
npx shadcn@4.24.1 add @t0/button @t0/card

# Install from URL directly
npx shadcn@4.24.1 add <registry-url>/r/button.json

# Install from local file
npx shadcn@4.24.1 add ./button.json
```

### Viewing Resources

Inspect registry items before installation:

```bash
# View a resource from a registry
npx shadcn@4.24.1 view @t0/button

# View multiple resources
npx shadcn@4.24.1 view @t0/button @t0/card

# View from URL
npx shadcn@4.24.1 view <registry-url>/r/button.json
```

The `view` command prints the item JSON: its metadata, its dependencies and registry dependencies, the content of every file, and any `cssVars`, `css` and `envVars`.

### Searching Registries

Search for available resources in registries:

```bash
# Search a specific registry
npx shadcn@4.24.1 search @t0

# Search with query
npx shadcn@4.24.1 search @t0 --query "button"

# Search multiple registries
npx shadcn@4.24.1 search @t0 @acme

# Limit results
npx shadcn@4.24.1 search @t0 --limit 10 --offset 20

# List all items (alias for search)
npx shadcn@4.24.1 list @t0
```

Search results include:

- Resource name and type
- Description
- Registry source

---

## Error Handling

These are the messages of version 4.24.1 of the CLI.

### Registry Not Configured

If you reference a registry that isn't configured:

```bash
npx shadcn@4.24.1 add @non-existent/component
```

Error:

```txt
Unknown registry "@non-existent". Make sure it is defined under "registries" in your components.json or package.json file:
{
  "registries": {
    "@non-existent": "[URL_TO_REGISTRY]"
  }
}
```

### Missing Environment Variables

If required environment variables are not set:

```txt
Registry "@private" requires the following environment variables:

  • REGISTRY_TOKEN
```

The CLI then suggests setting them in your `.env` or `.env.local` file.

### Resource Not Found

404 Not Found:

```txt
The item at <registry-url>/r/no-such-item.json was not found. It may not exist at the registry.
```

This usually means:

- The resource name is misspelled
- The resource doesn't exist in the registry
- The registry URL pattern is incorrect
- The registry was not built. For t0, run `pnpm registry:build`

### Authentication Failures

401 Unauthorized and 403 Forbidden print the same error:

```txt
You are not authorized to access the item at https://api.company.com/button.json. If this is a remote registry, you may need to authenticate.
```

When the server's JSON response has an `error` and a `message`, the CLI prints them below it, such as `[Forbidden] The item 'button' is restricted to the design team.`, and then suggests checking your credentials and environment variables.

---

## Creating Your Own Registry

To make your registry compatible with the namespace system, you can serve any type of resource - components, libraries, utilities, AI prompts, themes, configurations, or any other shareable code/content:

1. **Implement the registry item schema**: Your registry must return JSON that conforms to the [registry item schema](/docs/registry/registry-item-json).

2. **Support the URL pattern**: Include `{name}` in your URL template where the resource name will be inserted.

3. **Define resource types**: Use appropriate `type` fields to identify your resources (e.g., `registry:ui`, `registry:lib`, `registry:theme`, etc.).

4. **Handle authentication** (if needed): Accept authentication via headers or query parameters.

5. **Document your namespace**: Provide clear instructions for users to configure your registry:

```json title="components.json" showLineNumbers
{
  "registries": {
    "@your-registry": "https://your-domain.com/r/{name}.json"
  }
}
```

The [Getting Started](/docs/registry/getting-started) page shows how this repo does each step for `@t0`.

---

## Technical Details

### Parser Pattern

A namespaced address matches this pattern. Anything else is not read as a namespace:

```txt title="namespace-parser.js"
/^(@[a-zA-Z0-9](?:[a-zA-Z0-9-_]*[a-zA-Z0-9])?)\/(.+)$/
```

This ensures valid namespace formatting and proper component name extraction.

### Resolution Process

1. **Parse**: Extract namespace and component name from `@namespace/component`
2. **Lookup**: Find registry configuration for `@namespace`
3. **Build URL**: Replace placeholders with actual values
4. **Set Headers**: Apply authentication headers if configured
5. **Fetch**: Retrieve component from the resolved URL
6. **Validate**: Ensure response matches registry item schema
7. **Resolve Dependencies**: Recursively fetch any registry dependencies

### Cross-Registry Dependencies

When a component has dependencies from different registries, the resolver:

1. Sends each registry its own headers and parameters
2. Resolves each dependency from its respective source
3. Deduplicates files based on target paths
4. Merges configurations (`cssVars`, `css` and the rest) from all sources

---

## Best Practices

1. **Use environment variables** for sensitive data like API keys and tokens
2. **Namespace your registry** with a unique, descriptive name
3. **Document authentication requirements** clearly for users
4. **Implement proper error responses** with helpful messages
5. **Cache registry responses** when possible to improve performance
6. **Support style variants** if your components have multiple styles

---

## Troubleshooting

### Resources not found

- Verify the registry URL is correct and accessible
- Check that the `{name}` placeholder is included in the URL
- Ensure the resource exists in the registry: `npx shadcn@4.24.1 list @t0` lists every item
- For a local t0 registry, check that `pnpm registry:build` ran and the docs app is serving

### Authentication issues

- Confirm environment variables are set correctly
- Verify API keys/tokens are valid and not expired
- Check that headers are being sent in the correct format

### Dependency conflicts

- Review resources with the same target from different registries
- Use fully qualified names (`@namespace/resource`) to avoid ambiguity
- Ensure resource types are compatible when mixing registries
