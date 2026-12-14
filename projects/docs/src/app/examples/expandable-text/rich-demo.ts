import { Component } from '@angular/core';
import { Button } from '@/components/ui/button/button';
import {
  ExpandableText,
  ExpandableTextContent,
  ExpandableTextTrigger,
} from '@/components/ui/expandable-text/expandable-text';

@Component({
  selector: 'docs-expandable-text-rich-demo',
  imports: [Button, ExpandableText, ExpandableTextContent, ExpandableTextTrigger],
  template: `
    <div t0ExpandableText class="max-w-md text-sm">
      <div t0ExpandableTextContent>
        <div class="flex flex-col gap-3">
          <p>
            The house was built in 1928 and stands at the end of a quiet street. It has three bedrooms, a
            kitchen that opens to the garden, and a small workshop behind the garage.
          </p>
          <p>
            The roof and the windows are new. The heating runs on a heat pump since last winter, and the
            invoices of both are part of the papers.
          </p>
          <p>Visits are on Saturdays. <a t0Button variant="link" class="inline h-auto p-0" href="#visits">Book a visit</a></p>
        </div>
      </div>
      <button t0ExpandableTextTrigger more="Show the whole description" less="Show less of the description"></button>
    </div>
  `,
})
export class ExpandableTextRichDemo {}
