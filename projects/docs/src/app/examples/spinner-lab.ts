import { Component } from '@angular/core';
import { Badge } from '@/components/ui/badge/badge';
import { Button } from '@/components/ui/button/button';
import { Spinner } from '@/components/ui/spinner/spinner';

@Component({
  selector: 'docs-spinner-lab',
  imports: [Badge, Button, Spinner],
  template: `
    <div class="flex flex-col items-start gap-6">
      <div class="flex items-center gap-6">
        <svg t0Spinner role="status" aria-label="Loading, 12 pixels" class="size-3" />
        <svg t0Spinner role="status" aria-label="Loading, 16 pixels" />
        <svg t0Spinner role="status" aria-label="Loading, 24 pixels" class="size-6" />
        <svg t0Spinner role="status" aria-label="Loading, 32 pixels" class="size-8" />
      </div>
      <div class="flex items-center gap-6">
        <svg t0Spinner role="status" aria-label="Loading, muted" class="size-6 text-muted-foreground" />
        <svg t0Spinner role="status" aria-label="Loading, destructive" class="size-6 text-destructive" />
        <svg t0Spinner role="status" aria-label="Loading, thin stroke" class="size-6" strokeWidth="1" />
      </div>
      <div class="flex flex-wrap items-center gap-2">
        <button t0Button disabled size="sm" type="button">
          <svg t0Spinner data-icon="inline-start" aria-hidden="true" /> Saving
        </button>
        <button t0Button variant="outline" disabled size="sm" type="button">
          <svg t0Spinner data-icon="inline-start" aria-hidden="true" /> Please wait
        </button>
        <button t0Button variant="secondary" disabled size="sm" type="button">
          Processing <svg t0Spinner data-icon="inline-end" aria-hidden="true" />
        </button>
      </div>
      <div class="flex flex-wrap items-center gap-2">
        <span t0Badge><svg t0Spinner data-icon="inline-start" aria-hidden="true" /> Syncing</span>
        <span t0Badge variant="secondary">
          <svg t0Spinner data-icon="inline-start" aria-hidden="true" /> Updating
        </span>
        <span t0Badge variant="outline">
          <svg t0Spinner data-icon="inline-start" aria-hidden="true" /> Queued
        </span>
      </div>
    </div>
  `,
})
export class SpinnerLab {}
