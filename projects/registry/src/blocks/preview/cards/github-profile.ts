import { Component } from '@angular/core';
import { Button as ButtonPrimitive } from '@ui-sdk/angular/button';
import { Button } from '@/components/ui/button/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card/card';
import { Field, FieldDescription, FieldGroup, FieldLabel } from '@/components/ui/field/field';
import { Input } from '@/components/ui/input/input';
import { NativeSelect, NativeSelectOption, NativeSelectWrapper } from '@/components/ui/native-select/native-select';
import { Textarea } from '@/components/ui/textarea/textarea';

@Component({
  selector: 't0-github-profile',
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
    FieldDescription,
    FieldGroup,
    FieldLabel,
    Input,
    NativeSelect,
    NativeSelectOption,
    NativeSelectWrapper,
    Textarea,
  ],
  template: `
    <div t0Card class="mx-auto w-full max-w-md">
      <div t0CardHeader>
        <div t0CardTitle>Profile</div>
        <div t0CardDescription>Manage your profile information.</div>
      </div>
      <div t0CardContent>
        <form id="profile" (submit)="$event.preventDefault()">
          <div t0FieldGroup>
            <div t0Field>
              <!-- Field points the input's aria-labelledby here, which outranks an aria-label on the input. -->
              <label t0FieldLabel>Name <span class="sr-only">on your profile</span></label>
              <input t0Input placeholder="shadcn" />
              <p t0FieldDescription>
                Your name may appear around GitHub where you contribute or are mentioned. You can remove it at any time.
              </p>
            </div>
            <div t0Field>
              <label t0FieldLabel>Public Email</label>
              <div t0NativeSelectWrapper>
                <select t0NativeSelect>
                  <option t0NativeSelectOption value="m@shadcn.com">m&#64;shadcn.com</option>
                  <option t0NativeSelectOption value="m@gmail.com">m&#64;gmail.com</option>
                </select>
              </div>
              <p t0FieldDescription>
                You can manage verified email addresses in your
                <a uiButton href="#email-settings">email settings</a>.
              </p>
            </div>
            <div t0Field>
              <label t0FieldLabel>Bio</label>
              <textarea t0Textarea placeholder="Tell us a little bit about yourself"></textarea>
              <p t0FieldDescription>
                You can <span>&#64;mention</span> other users and organizations to link to them.
              </p>
            </div>
          </div>
        </form>
      </div>
      <div t0CardFooter>
        <button t0Button form="profile">Save Profile</button>
      </div>
    </div>
  `,
})
export class GithubProfile {}
