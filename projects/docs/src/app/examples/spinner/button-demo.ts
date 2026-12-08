import { Component } from '@angular/core';
import { Button } from '@/components/ui/button/button';
import { Spinner } from '@/components/ui/spinner/spinner';

@Component({
  selector: 'docs-spinner-button-demo',
  imports: [Button, Spinner],
  template: `
    <div class="flex flex-col items-center gap-4">
      <button t0Button size="sm" disabled>
        <svg t0Spinner data-icon="inline-start" aria-hidden="true" />
        Loading...
      </button>
      <button t0Button variant="outline" size="sm" disabled>
        <svg t0Spinner data-icon="inline-start" aria-hidden="true" />
        Please wait
      </button>
      <button t0Button variant="secondary" size="sm" disabled>
        <svg t0Spinner data-icon="inline-start" aria-hidden="true" />
        Processing
      </button>
    </div>
  `,
})
export class SpinnerButtonDemo {}
