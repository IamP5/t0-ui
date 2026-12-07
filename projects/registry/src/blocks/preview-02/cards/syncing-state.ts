import { Component } from '@angular/core';
import { Button } from '@/components/ui/button/button';
import { Card, CardContent } from '@/components/ui/card/card';
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from '@/components/ui/empty/empty';
import { Spinner } from '@/components/ui/spinner/spinner';

@Component({
  selector: 't0-syncing-state',
  imports: [
    Button,
    Card,
    CardContent,
    Empty,
    EmptyContent,
    EmptyDescription,
    EmptyHeader,
    EmptyMedia,
    EmptyTitle,
    Spinner,
  ],
  template: `
    <div t0Card>
      <div t0CardContent class="p-0">
        <div t0Empty class="p-4">
          <div t0EmptyHeader>
            <div t0EmptyMedia variant="icon">
              <svg t0Spinner></svg>
            </div>
            <div t0EmptyTitle>Syncing your accounts</div>
            <div t0EmptyDescription>
              We're pulling in your latest transactions. This usually takes a few seconds.
            </div>
          </div>
          <div t0EmptyContent>
            <button t0Button variant="outline" aria-label="Cancel syncing">Cancel</button>
          </div>
        </div>
      </div>
    </div>
  `,
})
export class SyncingState {}
