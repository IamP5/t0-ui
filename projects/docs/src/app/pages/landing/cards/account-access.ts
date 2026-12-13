import { Component } from '@angular/core';
import { Button as ButtonPrimitive } from '@ui-sdk/angular/button';
import { Button } from '../../../create/generated/ui/button/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '../../../create/generated/ui/card/card';
import { Field, FieldGroup, FieldLabel } from '../../../create/generated/ui/field/field';
import { Input } from '../../../create/generated/ui/input/input';
import { ItemContent, ItemDescription, ItemLink, ItemMedia, ItemTitle } from '../../../create/generated/ui/item/item';
import { LandingIcon } from './icons';

// Upstream's app/(app)/(root)/cards/account-access.tsx.
@Component({
  selector: 'docs-landing-account-access',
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
    LandingIcon,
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
            <label t0FieldLabel for="email-address">Email Address</label>
            <input t0Input id="email-address" type="email" placeholder="artist@studio.inc" />
          </div>
          <div t0Field>
            <div class="flex items-center justify-between">
              <label t0FieldLabel for="current-password">Current Password</label>
              <a uiButton href="#" class="text-xs font-medium tracking-wider text-muted-foreground uppercase hover:text-foreground">
                Forgot?
              </a>
            </div>
            <input t0Input id="current-password" type="password" placeholder="••••••••••••••••••••••••" />
          </div>
        </div>
      </div>
      <div t0CardFooter class="flex-col gap-4">
        <button t0Button class="w-full">
          <svg landingIcon="square-lock-02" />
          Update Security
        </button>
        <a t0ItemLink variant="muted" href="#">
          <div t0ItemMedia variant="icon">
            <svg landingIcon="alert-circle" class="text-destructive" />
          </div>
          <div t0ItemContent>
            <div t0ItemTitle>Danger Zone</div>
            <p t0ItemDescription class="line-clamp-1">Archive account and remove catalog</p>
          </div>
          <svg landingIcon="arrow-right-01" class="size-4" />
        </a>
      </div>
    </div>
  `,
})
export class LandingAccountAccess {}
