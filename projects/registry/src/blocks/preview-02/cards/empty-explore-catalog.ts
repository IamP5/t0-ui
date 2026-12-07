import { Component } from '@angular/core';
import { LucideAudioLines } from '@lucide/angular';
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

@Component({
  selector: 't0-empty-explore-catalog',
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
    LucideAudioLines,
  ],
  template: `
    <div t0Card>
      <div t0CardContent>
        <div t0Empty class="p-4">
          <div t0EmptyMedia variant="icon">
            <svg lucideAudioLines />
          </div>
          <div t0EmptyHeader>
            <div t0EmptyTitle>Explore Catalog</div>
            <div t0EmptyDescription>Check your ISRC codes, metadata, and visual assets before going live.</div>
          </div>
          <div t0EmptyContent>
            <button t0Button>View Catalog</button>
          </div>
        </div>
      </div>
    </div>
  `,
})
export class EmptyExploreCatalog {}
