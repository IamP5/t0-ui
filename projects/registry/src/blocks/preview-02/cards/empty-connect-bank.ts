import { Component } from '@angular/core';
import { LucideCreditCard } from '@lucide/angular';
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
  selector: 't0-empty-connect-bank',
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
    LucideCreditCard,
  ],
  template: `
    <div t0Card>
      <div t0CardContent>
        <div t0Empty class="p-4">
          <div t0EmptyMedia variant="icon">
            <svg lucideCreditCard />
          </div>
          <div t0EmptyHeader>
            <div t0EmptyTitle>Connect Bank</div>
            <div t0EmptyDescription>
              Link your payout method to receive monthly royalty distributions automatically.
            </div>
          </div>
          <div t0EmptyContent>
            <button t0Button>Set Up Payouts</button>
          </div>
        </div>
      </div>
    </div>
  `,
})
export class EmptyConnectBank {}
