import { Component } from '@angular/core';
import { Button as ButtonPrimitive } from '@ui-sdk/angular/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card/card';

@Component({
  selector: 't0-index-investing',
  imports: [ButtonPrimitive, Card, CardContent, CardDescription, CardHeader, CardTitle],
  template: `
    <div t0Card>
      <div t0CardHeader>
        <div t0CardTitle>Dollar-Cost Averaging</div>
        <div t0CardDescription>A strategy for building wealth over time.</div>
      </div>
      <div t0CardContent>
        <div t0CardDescription class="mt-3 text-sm leading-relaxed">
          <a uiButton href="#" class="underline underline-offset-4 hover:text-primary">Over time</a>, this smooths out
          the average cost of your investments. When prices drop, your fixed amount buys more shares. When prices rise,
          you buy fewer. The result is a lower average cost per share compared to lump-sum investing during volatile
          periods.
        </div>
      </div>
    </div>
  `,
})
export class IndexInvesting {}
