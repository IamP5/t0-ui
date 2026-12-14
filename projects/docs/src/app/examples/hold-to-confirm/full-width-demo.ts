import { Component } from '@angular/core';
import { Card, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card/card';
import { HoldToConfirm, HoldToConfirmProgress } from '@/components/ui/hold-to-confirm/hold-to-confirm';

@Component({
  selector: 'docs-hold-to-confirm-full-width-demo',
  imports: [Card, CardDescription, CardFooter, CardHeader, CardTitle, HoldToConfirm, HoldToConfirmProgress],
  template: `
    <div t0Card class="w-full max-w-sm">
      <div t0CardHeader>
        <div t0CardTitle>Transfer ownership</div>
        <div t0CardDescription>Ada Lovelace becomes the owner of this workspace, and you become a member.</div>
      </div>
      <div t0CardFooter>
        <div t0HoldToConfirm variant="secondary" class="w-full" confirmLabel="Transfer" question="Transfer the workspace to Ada Lovelace?">
          <span t0HoldToConfirmProgress></span>
          Hold to transfer
        </div>
      </div>
    </div>
  `,
})
export class HoldToConfirmFullWidthDemo {}
