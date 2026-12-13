---
title: Authentication
description: Secure your registry with authentication for private and personalized components.
---

Authentication lets you run private registries, control who can access your components, and give different teams or users different content. This guide shows common authentication patterns and how to set them up.

The t0 registry itself is public and needs no authentication. This page applies when you serve a private registry of your own next to it.

A private copy of t0 behind a token does not install as it stands. t0 lists each dependency as a URL, such as `<registry-url>/r/utils.json`, and the CLI sends a namespace's headers and params only with addresses in that namespace. With `@private` set up as below, `add @private/button` fetches `button.json` with the token and then gets a 401 for `utils.json`.

Authentication enables these use cases:

- **Private Components**: Keep your business logic and internal components secure
- **Team-Specific Resources**: Give different teams different components
- **Access Control**: Limit who can see sensitive or experimental components
- **Usage Analytics**: See who's using which components in your organization
- **Licensing**: Control who gets premium or licensed components

## Common Authentication Patterns

### Token-Based Authentication

The most common approach uses Bearer tokens or API keys:

```json title="components.json"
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

Set your token in environment variables. The CLI reads `.env` and `.env.local` in the project:

```bash title=".env.local"
REGISTRY_TOKEN=your_secret_token_here
```

### API Key Authentication

Some registries use API keys in headers:

```json title="components.json"
{
  "registries": {
    "@company": {
      "url": "https://api.company.com/registry/{name}.json",
      "headers": {
        "X-API-Key": "${API_KEY}",
        "X-Workspace-Id": "${WORKSPACE_ID}"
      }
    }
  }
}
```

### Query Parameter Authentication

For simpler setups, use query parameters:

```json title="components.json"
{
  "registries": {
    "@internal": {
      "url": "https://registry.company.com/{name}.json",
      "params": {
        "token": "${ACCESS_TOKEN}"
      }
    }
  }
}
```

This creates: `https://registry.company.com/button.json?token=your_token`

## Server-Side Implementation

Here's how to add authentication to your registry server.

### Next.js API Route Example

This repo has no Next.js app and no server: the docs app serves the registry as static files. To put a check in front of the files that `pnpm registry:build` writes, run a small Node server instead. This one needs nothing outside Node:

```js title="server.mjs" showLineNumbers
import { readFile } from "node:fs/promises"
import { createServer } from "node:http"
import { join } from "node:path"

const OUT = "projects/docs/public/r"

createServer(async (req, res) => {
  const url = new URL(req.url, "http://localhost")
  const send = (status, body) => {
    res.writeHead(status, { "content-type": "application/json" })
    res.end(typeof body === "string" ? body : JSON.stringify(body))
  }

  // Get the token from the Authorization header, or from the query.
  const token =
    req.headers.authorization?.replace("Bearer ", "") ??
    url.searchParams.get("token")

  if (token !== process.env.VALID_TOKEN) {
    return send(401, { error: "Unauthorized", message: "Check your token." })
  }

  const name = url.pathname.replace(/^\/r\//, "")
  if (!/^[a-z0-9-]+\.json$/.test(name)) {
    return send(404, { error: "Not found", message: "No such item." })
  }

  try {
    send(200, await readFile(join(OUT, name), "utf8"))
  } catch {
    send(404, { error: "Not found", message: "No such item." })
  }
}).listen(4300)
```

Start it from the root of the repo:

```bash
VALID_TOKEN=your_token node server.mjs
```

### Express.js Example

Express is not a dependency of this repo. The server above does what upstream's Express example does: it answers 401 without a valid token, 404 for an item it does not have, and the item JSON otherwise.

## Advanced Authentication Patterns

These patterns depend on your server and your data. This repo implements none of them.

### Team-Based Access

Give different teams different components: look up the team of the token, and serve only the items that team may install.

### User-Personalized Registries

Give users components based on their preferences: look up the user of the token, and return the version of the item that fits them.

### Temporary Access Tokens

Use expiring tokens for better security: store an expiry with each token, and answer 401 once it has passed.

## Multi-Registry Authentication

With [namespaced registries](/docs/registry/namespace), you can set up multiple registries with different authentication:

```json title="components.json"
{
  "registries": {
    "@t0": "<registry-url>/r/styles/{style}/{name}.json",
    "@internal": {
      "url": "https://internal.company.com/{name}.json",
      "headers": {
        "Authorization": "Bearer ${INTERNAL_TOKEN}"
      }
    },
    "@premium": {
      "url": "https://premium.company.com/{name}.json",
      "headers": {
        "X-License-Key": "${LICENSE_KEY}"
      }
    }
  }
}
```

This lets you:

- Mix public and private registries
- Use different authentication per registry
- Organize components by access level

## Security Best Practices

### Use Environment Variables

Never commit tokens to version control. Always use environment variables:

```bash title=".env.local"
REGISTRY_TOKEN=your_secret_token_here
API_KEY=your_api_key_here
```

Then reference them in `components.json`:

```json title="components.json"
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

### Use HTTPS

Always use HTTPS URLs for registries to protect your tokens in transit. The CLI also fetches `http://` URLs, so nothing stops a token from going out in clear text if the URL is wrong.

```json title="components.json"
{
  "registries": {
    "@secure": "https://registry.company.com/{name}.json"
  }
}
```

### Add Rate Limiting

Protect your registry from abuse by limiting the requests each client can make, in your server or in front of it. When a client is over the limit, answer `429`.

### Rotate Tokens

Change access tokens regularly, and give each one an expiry.

### Log Access

Track registry access for security and analytics: log the time, the item and the user of each request.

## Testing Authentication

Test your authenticated registry locally:

```bash
# Test with curl.
curl -H "Authorization: Bearer your_token" \
  http://localhost:4300/r/button.json

# Test with the CLI.
REGISTRY_TOKEN=your_token npx shadcn@4.24.1 view @private/button
```

## Error Handling

The shadcn CLI stops with an error when the registry refuses a request:

- **401 Unauthorized**: Token is invalid or missing
- **403 Forbidden**: Token lacks permission for this resource
- **429 Too Many Requests**: Rate limit exceeded

For 401 and 403, version 4.24.1 prints the same message, that you are not authorized to access the item. For 429 it prints `Failed to fetch from registry (429)` with the URL.

### Custom Error Messages

Your registry server can return an `error` and a `message` in the JSON body of a 401 or 403, and the CLI will display them to users. Send both: with an `error` and no `message`, version 4.24.1 prints `undefined` after the error. In the server above:

```js title="server.mjs" showLineNumbers
if (token !== process.env.VALID_TOKEN) {
  return send(401, {
    error: "Unauthorized",
    message: "Authentication required. Set REGISTRY_TOKEN in your .env file.",
  })
}
```

The user will see:

```txt
You are not authorized to access the item at http://localhost:4300/r/button.json. If this is a remote registry, you may need to authenticate.

Message:
[Unauthorized] Authentication required. Set REGISTRY_TOKEN in your .env file.
```

This helps provide context-specific guidance, such as a token that has expired or an item that only one team may install.

## Next Steps

To set up authentication with multiple registries and advanced patterns, see the [Namespaced Registries](/docs/registry/namespace) documentation. It covers:

- Setting up multiple authenticated registries
- Using different authentication per namespace
- Cross-registry dependency resolution
- How the CLI resolves and overrides items
