import { Component } from '@angular/core';
import {
  ExpandableText,
  ExpandableTextContent,
  ExpandableTextTrigger,
} from '@/components/ui/expandable-text/expandable-text';

@Component({
  selector: 'docs-expandable-text-lines-demo',
  imports: [ExpandableText, ExpandableTextContent, ExpandableTextTrigger],
  template: `
    <div t0ExpandableText [lines]="2" class="max-w-md text-sm">
      <p t0ExpandableTextContent>
        We changed how the sync works. A file you edit offline now waits in a queue and goes up when the
        connection is back, in the order you saved it. If somebody else changed the same file in the
        meantime, you see both versions side by side and choose one, or keep the two of them. Large files
        go up in parts, so a lost connection no longer starts them over.
      </p>
      <button t0ExpandableTextTrigger></button>
    </div>
  `,
})
export class ExpandableTextLinesDemo {}
