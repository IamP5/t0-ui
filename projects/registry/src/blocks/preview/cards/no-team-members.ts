import { Component } from '@angular/core';
import { Avatar, AvatarFallback, AvatarGroup, AvatarImage } from '@/components/ui/avatar/avatar';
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
  selector: 't0-no-team-members',
  imports: [
    Avatar,
    AvatarFallback,
    AvatarGroup,
    AvatarImage,
    Button,
    Card,
    CardContent,
    Empty,
    EmptyContent,
    EmptyDescription,
    EmptyHeader,
    EmptyMedia,
    EmptyTitle,
  ],
  template: `
    <div t0Card>
      <div t0CardContent>
        <div t0Empty class="h-56 border">
          <div t0EmptyHeader>
            <div t0EmptyMedia>
              <div t0AvatarGroup class="grayscale">
                <span t0Avatar size="lg">
                  <img t0AvatarImage src="https://github.com/shadcn.png" alt="@shadcn" />
                  <span t0AvatarFallback>CN</span>
                </span>
                <span t0Avatar size="lg">
                  <img t0AvatarImage src="https://github.com/maxleiter.png" alt="@maxleiter" />
                  <span t0AvatarFallback>LR</span>
                </span>
                <span t0Avatar size="lg">
                  <img t0AvatarImage src="https://github.com/evilrabbit.png" alt="@evilrabbit" />
                  <span t0AvatarFallback>ER</span>
                </span>
              </div>
            </div>
            <div t0EmptyTitle>No Team Members</div>
            <div t0EmptyDescription>Invite your team to collaborate on this project.</div>
          </div>
          <div t0EmptyContent>
            <button t0Button size="sm">Invite Members</button>
          </div>
        </div>
      </div>
    </div>
  `,
})
export class NoTeamMembers {}
