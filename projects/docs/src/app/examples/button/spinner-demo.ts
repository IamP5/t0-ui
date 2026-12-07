import { Component } from '@angular/core';
import { Button } from '@/components/ui/button/button';
import { Spinner } from '@/components/ui/spinner/spinner';

@Component({
  selector: 'docs-button-spinner-demo',
  imports: [Button, Spinner],
  template: `
    <div class="flex gap-2">
      <button t0Button variant="outline" disabled>
        <svg t0Spinner data-icon="inline-start" />
        Generating
      </button>
      <button t0Button variant="secondary" disabled>
        Downloading
        <svg t0Spinner data-icon="inline-start" />
      </button>
    </div>
  `,
})
export class ButtonSpinnerDemo {}
