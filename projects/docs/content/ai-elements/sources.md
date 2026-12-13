---
title: Sources
description: Displays the links the agent used for a reply.
---

::preview name="ai-elements-sources" previewClass="h-auto"

Sources is a line that lists the links the agent used for a reply. It says how many there are, like "Used 3 sources", and opens into a link for each one.

Sources is built with `t0Trace` with a `t0TraceCollapsible` for the list.

## Installation

Sources is built with the [Trace](/docs/components/trace) component.

```bash
npx shadcn@4.24.1 add @t0/trace
```

## Usage

```ts showLineNumbers
import { Button as ButtonPrimitive } from '@ui-sdk/angular/button';
import {
  Trace,
  TraceCollapsible,
  TraceCollapsiblePanel,
  TraceCollapsibleTrigger,
  TraceIcon,
  TraceLine,
  TraceTitle,
} from '@/components/ui/trace/trace';
```

```angular-html showLineNumbers
<div t0Trace>
  <div t0TraceCollapsible>
    <button t0TraceCollapsibleTrigger>
      <span t0TraceLine>
        <span t0TraceIcon><svg lucideGlobe /></span>
        <span t0TraceTitle>Used {{ sources.length }} sources</span>
      </span>
    </button>
    <div t0TraceCollapsiblePanel>
      <div t0Trace>
        @for (source of sources; track source.url) {
          <a uiButton [href]="source.url" target="_blank" rel="noreferrer">
            <span t0TraceLine>
              <span t0TraceIcon><svg lucideGlobe /></span>
              <span t0TraceTitle>
                {{ source.title ?? hostname(source.url) }}
                <span class="sr-only"> (opens in a new tab)</span>
              </span>
              <span t0TraceIcon><svg lucideArrowUpRight /></span>
            </span>
          </a>
        }
      </div>
    </div>
  </div>
</div>
```

## AI SDK

Collect the `source-url` parts of a message and render them after the text. The agent can cite the same page more than once, so dedupe them by `url`.

```ts showLineNumbers
const sources = message.parts
  .filter((part) => part.type === 'source-url')
  .filter((part, index, all) => all.findIndex((other) => other.url === part.url) === index);
```

`title` is optional on a `source-url` part. Fall back to the hostname of the URL.

## Accessibility

Each source is a plain link inside the list.

- Links open in a new tab. Add `sr-only` text, like "(opens in a new tab)", so screen readers announce it.
- The arrow icon is decorative. The title is the name of the link.
- The count in the trigger, like "Used 3 sources", tells the person what opens before they open it.

## API Reference

See [Trace](/docs/components/trace#api-reference).
