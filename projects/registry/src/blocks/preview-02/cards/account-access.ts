import { Component } from '@angular/core';
import { LucideArrowRight, LucideCircleExclamationPoint, LucideLockKeyhole } from '@lucide/angular';
import { Button as ButtonPrimitive } from '@ui-sdk/angular/button';
import { Button } from '@/components/ui/button/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card/card';
import { Field, FieldGroup, FieldLabel } from '@/components/ui/field/field';
import { Input } from '@/components/ui/input/input';
import { ItemContent, ItemDescription, ItemLink, ItemMedia, ItemTitle } from '@/components/ui/item/item';

@Component({
  selector: 't0-account-access',
  imports: [
    Button,
    ButtonPrimitive,
    Card,
    CardContent,
    CardDescription,
    CardFooter,
    CardHeader,
    CardTitle,
    Field,
    FieldGroup,
    FieldLabel,
    Input,
    ItemContent,
    ItemDescription,
    ItemLink,
    ItemMedia,
    ItemTitle,
    LucideArrowRight,
    LucideCircleExclamationPoint,
    LucideLockKeyhole,
  ],
  template: `
    <div t0Card>
      <div t0CardHeader>
        <div t0CardTitle>Account Access</div>
        <div t0CardDescription>Update your credentials or re-authenticate.</div>
      </div>
      <div t0CardContent>
        <div t0FieldGroup>
          <div t0Field>
            <label t0FieldLabel>Email Address</label>
            <input t0Input type="email" defaultValue="artist@studio.inc" />
          </div>
          <div t0Field>
            <div class="flex items-center justify-between">
              <label t0FieldLabel>Current Password</label>
              <a
                uiButton
                href="#"
                class="text-xs font-medium tracking-wider text-muted-foreground uppercase hover:text-foreground"
              >
                Forgot?
              </a>
            </div>
            <input t0Input type="password" defaultValue="password123" />
          </div>
        </div>
      </div>
      <div t0CardFooter class="flex-col gap-4">
        <button t0Button class="w-full">
          <svg lucideLockKeyhole />
          Update Security
        </button>
        <a t0ItemLink variant="muted" href="#">
          <div t0ItemMedia variant="icon">
            <svg lucideCircleExclamationPoint class="text-destructive" />
          </div>
          <div t0ItemContent>
            <div t0ItemTitle>Danger Zone</div>
            <p t0ItemDescription class="line-clamp-1">Archive account and remove catalog</p>
          </div>
          <svg lucideArrowRight class="size-4" />
        </a>
      </div>
    </div>
  `,
})
export class AccountAccess {}
