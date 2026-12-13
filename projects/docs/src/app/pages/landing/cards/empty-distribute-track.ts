import { Component } from '@angular/core';
import { Button } from '../../../create/generated/ui/button/button';
import { Card, CardContent } from '../../../create/generated/ui/card/card';
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from '../../../create/generated/ui/empty/empty';
import { LandingIcon } from './icons';

// Upstream's app/(app)/(root)/cards/empty-distribute-track.tsx.
@Component({
  selector: 'docs-landing-empty-distribute-track',
  imports: [Button, Card, CardContent, Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle, LandingIcon],
  template: `
    <div t0Card>
      <div t0CardContent>
        <div t0Empty class="p-4">
          <div t0EmptyMedia variant="icon">
            <svg landingIcon="add-01" />
          </div>
          <div t0EmptyHeader>
            <div t0EmptyTitle>Distribute Track</div>
            <div t0EmptyDescription>
              Upload your first master to start reaching listeners on Spotify, Apple Music, and more.
            </div>
          </div>
          <div t0EmptyContent>
            <button t0Button>Create Release</button>
          </div>
        </div>
      </div>
    </div>
  `,
})
export class LandingEmptyDistributeTrack {}
