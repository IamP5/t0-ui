import { Component } from '@angular/core';
import { LucideCheck, LucideCreditCard, LucideInfo, LucideMail, LucideSearch, LucideStar } from '@lucide/angular';
import { InputGroup, InputGroupAddon, InputGroupInput } from '@/components/ui/input-group/input-group';

@Component({
  selector: 'docs-input-group-icon-demo',
  imports: [InputGroup, InputGroupAddon, InputGroupInput, LucideCheck, LucideCreditCard, LucideInfo, LucideMail, LucideSearch, LucideStar],
  template: `
    <div class="grid w-full max-w-sm gap-6">
      <div t0InputGroup>
        <input t0InputGroupInput aria-label="Search" placeholder="Search..." />
        <div t0InputGroupAddon>
          <svg lucideSearch />
        </div>
      </div>
      <div t0InputGroup>
        <input t0InputGroupInput type="email" aria-label="Email" placeholder="Enter your email" />
        <div t0InputGroupAddon>
          <svg lucideMail />
        </div>
      </div>
      <div t0InputGroup>
        <input t0InputGroupInput aria-label="Card number" placeholder="Card number" />
        <div t0InputGroupAddon>
          <svg lucideCreditCard />
        </div>
        <div t0InputGroupAddon align="inline-end">
          <svg lucideCheck />
        </div>
      </div>
      <div t0InputGroup>
        <input t0InputGroupInput aria-label="Favorite card" placeholder="Card number" />
        <div t0InputGroupAddon align="inline-end">
          <svg lucideStar />
          <svg lucideInfo />
        </div>
      </div>
    </div>
  `,
})
export class InputGroupIconDemo {}
