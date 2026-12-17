---
title: Test Results
description: Displays a test run by the agent, with its suites and failures.
---

::preview name="ai-elements-test-results" previewClass="h-auto"

Test Results is a test run by the agent. The summary line counts what passed and failed. Open it to see each suite, its tests, and the error for each failure.

Test Results is built with `t0Trace` with a `t0TraceCollapsible` for the run and for each suite.

## Installation

Test Results is built with the [Trace](/docs/components/trace) and [Code Block](/docs/components/code-block) components.

```bash
npx shadcn@4.24.1 add @t0/trace @t0/code-block
```

## Usage

```ts showLineNumbers
import { CodeBlock, CodeBlockContent } from '@/components/ui/code-block/code-block';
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
      <span t0TraceLine status="error">
        <span t0TraceIcon><svg lucideFlaskConical /></span>
        <span t0TraceTitle>Ran 2 tests, 1 failed</span>
      </span>
    </button>
    <div t0TraceCollapsiblePanel>
      <div t0Trace>
        <span t0TraceLine>
          <span t0TraceIcon><svg lucideCheck /></span>
          <span t0TraceTitle>creates a user</span>
        </span>
        <div t0TraceCollapsible>
          <button t0TraceCollapsibleTrigger>
            <span t0TraceLine status="error">
              <span t0TraceIcon><svg lucideX /></span>
              <span t0TraceTitle>updates a user profile</span>
            </span>
          </button>
          <div t0TraceCollapsiblePanel>
            <div t0CodeBlock size="sm">
              <pre t0CodeBlockContent wrap class="max-h-64">Expected status 200, received 500</pre>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</div>
```

## Suites

Group tests by file. Each suite is a collapsible line with a `t0Trace` of its tests. Open the suites that have a failure.

::preview name="ai-elements-test-results-suites" previewClass="h-auto"

```angular-html showLineNumbers
<div t0TraceCollapsible [defaultOpen]="failed > 0">
  <button t0TraceCollapsibleTrigger>
    <span t0TraceLine [status]="failed > 0 ? 'error' : undefined">
      <span t0TraceIcon><svg lucideFileCode /></span>
      <span t0TraceTitle>user-api.test.ts, 14 tests, 2 failed</span>
    </span>
  </button>
  <div t0TraceCollapsiblePanel>
    <div t0Trace>…</div>
  </div>
</div>
```

## AI SDK

Run the tests as a tool and render its output. The tool states map the same way as in [Tool](/docs/ai-elements/tool#states).

```ts showLineNumbers
const tests = part.output.suites.flatMap((suite) => suite.tests);
const failed = tests.filter((test) => test.status === 'failed').length;
```

```angular-html showLineNumbers
<div t0TraceCollapsible [defaultOpen]="failed > 0">
  <button t0TraceCollapsibleTrigger>
    <span t0TraceLine [status]="failed > 0 ? 'error' : undefined">
      <span t0TraceIcon><svg lucideFlaskConical /></span>
      <span t0TraceTitle>Ran {{ tests.length }} tests{{ failed > 0 ? ', ' + failed + ' failed' : '' }}</span>
    </span>
  </button>
  <div t0TraceCollapsiblePanel>…</div>
</div>
```

## API Reference

See [Trace](/docs/components/trace#api-reference).
