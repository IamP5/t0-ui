---
title: File Tree
description: The files the agent changed, as a folder tree.
---

::preview name="ai-elements-file-tree" previewClass="h-auto"

File Tree is the files the agent changed, shown as folders you can open. A folder is a [Collapsible](/docs/components/collapsible). A file is a [Button](/docs/components/button). For a single file the agent read or edited, use a [Tool](/docs/ai-elements/tool) line instead.

## Installation

File Tree is built with the [Collapsible](/docs/components/collapsible) and [Button](/docs/components/button) components.

```bash
npx shadcn@4.24.1 add @t0/collapsible @t0/button
```

## Usage

Render nodes recursively. Nest each folder's children in its `t0CollapsiblePanel`.

```angular-html showLineNumbers
<ng-template #tree let-nodes>
  @for (node of nodes; track node.path) {
    @if (node.type === 'folder') {
      <div t0Collapsible defaultOpen>
        <button t0CollapsibleTrigger variant="ghost" size="sm" class="w-full justify-start">
          <svg lucideChevronRight class="transition-transform group-data-open/button:rotate-90" />
          <svg lucideFolder />
          {{ node.name }}
        </button>
        <div t0CollapsiblePanel>
          <div class="ml-4 flex flex-col">
            <ng-container *ngTemplateOutlet="tree; context: { $implicit: node.children }" />
          </div>
        </div>
      </div>
    } @else {
      <!-- the file button below -->
    }
  }
</ng-template>
```

```angular-html showLineNumbers
<button t0Button variant="ghost" size="sm" class="w-full justify-start" (action)="select(node.path)">
  <svg lucideFile />
  {{ node.name }}
</button>
```

See [Collapsible](/docs/components/collapsible#file-tree).
