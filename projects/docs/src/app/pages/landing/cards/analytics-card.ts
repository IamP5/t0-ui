import { Component } from '@angular/core';
import { Badge } from '../../../create/generated/ui/badge/badge';
import { Button } from '../../../create/generated/ui/button/button';
import { Card, CardAction, CardDescription, CardHeader, CardTitle } from '../../../create/generated/ui/card/card';

// Upstream's app/(app)/(root)/cards/analytics-card.tsx: the trend is two paths of its own, not a chart.
@Component({
  selector: 'docs-landing-analytics-card',
  imports: [Badge, Button, Card, CardAction, CardDescription, CardHeader, CardTitle],
  template: `
    <div t0Card class="mx-auto w-full max-w-sm data-[size=sm]:pb-0" size="sm">
      <div t0CardHeader>
        <div t0CardTitle>Analytics</div>
        <div t0CardDescription>418.2K Visitors <span t0Badge>+10%</span></div>
        <div t0CardAction>
          <button t0Button variant="outline" size="sm">View Analytics</button>
        </div>
      </div>
      <svg viewBox="0 0 100 86" preserveAspectRatio="none" class="aspect-[1/0.35] w-full text-chart-1" role="img" aria-label="Visitor trend">
        <svg:path d="M0 52L18 40L36 46L54 70L72 50L100 49V86H0Z" fill="currentColor" opacity="0.28" />
        <svg:path
          d="M0 52L18 40L36 46L54 70L72 50L100 49"
          fill="none"
          stroke="currentColor"
          stroke-width="1.5"
          vector-effect="non-scaling-stroke"
        />
      </svg>
    </div>
  `,
})
export class LandingAnalyticsCard {}
