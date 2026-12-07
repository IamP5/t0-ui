import { Component } from '@angular/core';
import { LucideCamera, LucideCirclePlus, LucideCloud, LucideGlobe } from '@lucide/angular';
import { Button } from '@/components/ui/button/button';
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from '@/components/ui/card/card';
import { Field, FieldGroup, FieldLabel } from '@/components/ui/field/field';
import { InputGroup, InputGroupAddon, InputGroupInput } from '@/components/ui/input-group/input-group';

@Component({
  selector: 't0-social-links',
  imports: [
    Button,
    Card,
    CardContent,
    CardFooter,
    CardHeader,
    CardTitle,
    Field,
    FieldGroup,
    FieldLabel,
    InputGroup,
    InputGroupAddon,
    InputGroupInput,
    LucideCamera,
    LucideCirclePlus,
    LucideCloud,
    LucideGlobe,
  ],
  template: `
    <div t0Card>
      <div t0CardHeader>
        <div t0CardTitle>Social Links</div>
      </div>
      <div t0CardContent>
        <div t0FieldGroup>
          <div t0Field>
            <label t0FieldLabel for="spotify-url">Spotify Artist URL</label>
            <div t0InputGroup>
              <div t0InputGroupAddon><svg lucideCirclePlus /></div>
              <input t0InputGroupInput id="spotify-url" defaultValue="spotify.com/artist/3j...2k" />
            </div>
          </div>
          <div t0Field>
            <label t0FieldLabel for="instagram-handle">Instagram Handle</label>
            <div t0InputGroup>
              <div t0InputGroupAddon><svg lucideCamera /></div>
              <input t0InputGroupInput id="instagram-handle" defaultValue="@julianduryea_music" />
            </div>
          </div>
          <div t0Field>
            <label t0FieldLabel for="soundcloud-url">SoundCloud URL</label>
            <div t0InputGroup>
              <div t0InputGroupAddon><svg lucideCloud /></div>
              <input t0InputGroupInput id="soundcloud-url" placeholder="soundcloud.com/username" />
            </div>
          </div>
          <div t0Field>
            <label t0FieldLabel for="website-url">Website</label>
            <div t0InputGroup>
              <div t0InputGroupAddon><svg lucideGlobe /></div>
              <input t0InputGroupInput id="website-url" placeholder="https://yoursite.com" />
            </div>
          </div>
        </div>
      </div>
      <div t0CardFooter class="justify-end gap-2">
        <button t0Button variant="secondary">Discard</button>
        <button t0Button>Save Changes</button>
      </div>
    </div>
  `,
})
export class SocialLinks {}
