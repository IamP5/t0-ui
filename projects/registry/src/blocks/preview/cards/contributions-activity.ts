import { Component } from '@angular/core';
import { Button } from '@/components/ui/button/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card/card';
import { Checkbox } from '@/components/ui/checkbox/checkbox';
import {
  Field,
  FieldContent,
  FieldDescription,
  FieldGroup,
  FieldLabel,
  FieldLegend,
  FieldSet,
} from '@/components/ui/field/field';

@Component({
  selector: 't0-contributions-activity',
  imports: [
    Button,
    Card,
    CardContent,
    CardDescription,
    CardFooter,
    CardHeader,
    CardTitle,
    Checkbox,
    Field,
    FieldContent,
    FieldDescription,
    FieldGroup,
    FieldLabel,
    FieldLegend,
    FieldSet,
  ],
  template: `
    <div t0Card>
      <div t0CardHeader>
        <div t0CardTitle>Contributions & Activity</div>
        <div t0CardDescription>Manage your contributions and activity visibility.</div>
      </div>
      <div t0CardContent>
        <form id="contributions-activity">
          <div t0FieldGroup>
            <fieldset t0FieldSet>
              <legend t0FieldLegend class="sr-only">Contributions & activity</legend>
              <div t0FieldGroup>
                <div t0Field orientation="horizontal">
                  <button t0Checkbox id="activity-private-profile"></button>
                  <div t0FieldContent>
                    <label t0FieldLabel for="activity-private-profile">Make profile private and hide activity</label>
                    <p t0FieldDescription>
                      Enabling this will hide your contributions and activity from your GitHub profile and from social
                      features like followers, stars, feeds, leaderboards and releases.
                    </p>
                  </div>
                </div>
              </div>
            </fieldset>
          </div>
        </form>
      </div>
      <div t0CardFooter>
        <button t0Button form="contributions-activity">Save Changes</button>
      </div>
    </div>
  `,
})
export class ContributionsActivity {}
