import { Component } from '@angular/core';
import { Button } from '@/components/ui/button/button';
import { Card, CardContent } from '@/components/ui/card/card';
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyTitle } from '@/components/ui/empty/empty';

@Component({
  selector: 't0-anomaly-alert',
  imports: [Button, Card, CardContent, Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyTitle],
  template: `
    <div t0Card>
      <div t0CardContent>
        <div t0Empty class="h-48">
          <div t0EmptyHeader>
            <div t0EmptyTitle>Get alerted for anomalies</div>
            <div t0EmptyDescription>Automatically monitor your projects for anomalies and get notified.</div>
          </div>
          <div t0EmptyContent>
            <button t0Button data-agent-confirm="Upgrades the plan to Observability Plus, which is billed">
              Upgrade to Observability Plus
            </button>
          </div>
        </div>
      </div>
    </div>
  `,
})
export class AnomalyAlert {}
