import { Component } from '@angular/core';
import { Button } from '@/components/ui/button/button';
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from '@/components/ui/empty/empty';
import { Spinner } from '@/components/ui/spinner/spinner';

@Component({
  selector: 'docs-spinner-empty-demo',
  imports: [Button, Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle, Spinner],
  template: `
    <div t0Empty class="w-full">
      <div t0EmptyHeader>
        <div t0EmptyMedia variant="icon">
          <svg t0Spinner />
        </div>
        <div t0EmptyTitle>Processing your request</div>
        <div t0EmptyDescription>Please wait while we process your request. Do not refresh the page.</div>
      </div>
      <div t0EmptyContent>
        <button t0Button variant="outline" size="sm">Cancel</button>
      </div>
    </div>
  `,
})
export class SpinnerEmptyDemo {}
