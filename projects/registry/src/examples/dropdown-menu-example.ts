import { Component, signal } from '@angular/core';
import {
  LucideActivity,
  LucideArchive,
  LucideArrowDown,
  LucideArrowRight,
  LucideArrowUp,
  LucideBell,
  LucideBuildingComplex,
  LucideCircleQuestionMark,
  LucideCirclePlus,
  LucideClipboardPaste,
  LucideCopy,
  LucideCreditCard,
  LucideLogOut,
  LucideMail,
  LucideMessageSquare,
  LucidePanelLeft,
  LucidePanelsTopLeft,
  LucidePencil,
  LucideScissors,
  LucideSettings,
  LucideShare,
  LucideTrash,
  LucideUser,
  LucideUsers,
  LucideWallet,
} from '@lucide/angular';
import { Example, ExampleWrapper } from '@/components/example';
import {
  Dialog,
  DialogBackdrop,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog/dialog';
import {
  Menu,
  MenuCheckboxItem,
  MenuContent,
  MenuGroup,
  MenuGroupLabel,
  MenuHighlight,
  MenuItem,
  MenuRadioGroup,
  MenuRadioItem,
  MenuSeparator,
  MenuShortcut,
  MenuSub,
  MenuSubContent,
  MenuSubTrigger,
  MenuTrigger,
} from '@/components/ui/dropdown-menu/dropdown-menu';
import { PopupLazy } from '@/lib/popup';

type Notification = 'email' | 'sms' | 'push';

@Component({
  selector: 't0-dropdown-menu-example',
  imports: [
    Dialog,
    DialogBackdrop,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
    Example,
    ExampleWrapper,
    LucideActivity,
    LucideArchive,
    LucideArrowDown,
    LucideArrowRight,
    LucideArrowUp,
    LucideBell,
    LucideBuildingComplex,
    LucideCircleQuestionMark,
    LucideCirclePlus,
    LucideClipboardPaste,
    LucideCopy,
    LucideCreditCard,
    LucideLogOut,
    LucideMail,
    LucideMessageSquare,
    LucidePanelLeft,
    LucidePanelsTopLeft,
    LucidePencil,
    LucideScissors,
    LucideSettings,
    LucideShare,
    LucideTrash,
    LucideUser,
    LucideUsers,
    LucideWallet,
    Menu,
    MenuCheckboxItem,
    MenuContent,
    MenuGroup,
    MenuGroupLabel,
    MenuItem,
    MenuRadioGroup,
    MenuRadioItem,
    MenuSeparator,
    MenuShortcut,
    MenuSub,
    MenuSubContent,
    MenuSubTrigger,
    MenuTrigger,
    MenuHighlight,
    PopupLazy,
  ],
  template: `
    <div t0ExampleWrapper>
      <div t0Example title="Basic">
        <ng-container t0Menu presentation="auto">
          <button t0MenuTrigger variant="outline" class="w-fit" aria-label="Open Basic">Open</button>
          <div t0MenuContent>
            <ng-container *t0PopupLazy>
              <span t0MenuHighlight></span>
              <div t0MenuGroup>
                <div t0MenuGroupLabel>My Account</div>
                <div t0MenuItem>Profile</div>
                <div t0MenuItem>Billing</div>
                <div t0MenuItem>Settings</div>
              </div>
              <div t0MenuSeparator></div>
              <div t0MenuItem>GitHub</div>
              <div t0MenuItem>Support</div>
              <div t0MenuItem disabled>API</div>
            </ng-container>
          </div>
        </ng-container>
      </div>

      <div t0Example title="Complex">
        <ng-container t0Menu presentation="auto">
          <button t0MenuTrigger variant="outline" class="w-fit">Complex Menu</button>
          <div t0MenuContent class="w-56">
            <ng-container *t0PopupLazy>
              <span t0MenuHighlight></span>
              <div t0MenuGroup>
                <div t0MenuGroupLabel>My Account</div>
                <div t0MenuItem shortcut="mod+shift+p">
                  <svg lucideUser />
                  Profile
                  <span t0MenuShortcut></span>
                </div>
                <div t0MenuItem shortcut="mod+b">
                  <svg lucideCreditCard />
                  Billing
                  <span t0MenuShortcut></span>
                </div>
                <div t0MenuItem shortcut="mod+s">
                  <svg lucideSettings />
                  Settings
                  <span t0MenuShortcut></span>
                </div>
              </div>
              <div t0MenuSeparator></div>
              <div t0MenuGroup>
                <div t0MenuGroupLabel>View</div>
                <div t0MenuCheckboxItem value="sidebar" [(checked)]="complexSidebar">
                  <svg lucidePanelLeft />
                  Sidebar
                </div>
                <div t0MenuCheckboxItem value="status-bar" [(checked)]="complexStatusBar">
                  <svg lucidePanelsTopLeft />
                  Status Bar
                </div>
              </div>
              <div t0MenuSeparator></div>
              <div t0MenuGroup>
                <ng-container t0MenuSub>
                  <div t0MenuSubTrigger>
                    <svg lucideUsers />
                    Invite Users
                  </div>
                  <div t0MenuSubContent>
                    <span t0MenuHighlight></span>
                    <div t0MenuGroup>
                      <div t0MenuItem>
                        <svg lucideMail />
                        Email
                      </div>
                      <div t0MenuItem>
                        <svg lucideMessageSquare />
                        Message
                      </div>
                    </div>
                    <div t0MenuSeparator></div>
                    <div t0MenuGroup>
                      <div t0MenuItem>
                        <svg lucideCirclePlus />
                        More...
                      </div>
                    </div>
                  </div>
                </ng-container>
              </div>
              <div t0MenuSeparator></div>
              <div t0MenuGroup>
                <div t0MenuItem>
                  <svg lucideCircleQuestionMark />
                  Support
                </div>
                <div t0MenuItem variant="destructive" shortcut="mod+shift+q" data-agent-confirm="Signs you out of your account">
                  <svg lucideLogOut />
                  Sign Out
                  <span t0MenuShortcut></span>
                </div>
              </div>
            </ng-container>
          </div>
        </ng-container>
      </div>

      <div t0Example title="Sides" class="col-span-2">
        <div class="flex flex-wrap justify-center gap-2">
          @for (side of sides; track side) {
            <ng-container t0Menu presentation="auto">
              <button t0MenuTrigger variant="outline" class="w-fit capitalize">{{ side }}</button>
              <div t0MenuContent [side]="side">
                <ng-container *t0PopupLazy>
                  <span t0MenuHighlight></span>
                  <div t0MenuGroup>
                    <div t0MenuItem>Profile</div>
                    <div t0MenuItem>Billing</div>
                    <div t0MenuItem>Settings</div>
                  </div>
                </ng-container>
              </div>
            </ng-container>
          }
        </div>
      </div>

      <div t0Example title="With Icons">
        <ng-container t0Menu presentation="auto">
          <button t0MenuTrigger variant="outline" class="w-fit" aria-label="Open With Icons">Open</button>
          <div t0MenuContent>
            <ng-container *t0PopupLazy>
              <span t0MenuHighlight></span>
              <div t0MenuItem>
                <svg lucideUser />
                Profile
              </div>
              <div t0MenuItem>
                <svg lucideCreditCard />
                Billing
              </div>
              <div t0MenuItem>
                <svg lucideSettings />
                Settings
              </div>
              <div t0MenuSeparator></div>
              <div t0MenuItem variant="destructive" data-agent-confirm="Logs you out of your account">
                <svg lucideLogOut />
                Log out
              </div>
            </ng-container>
          </div>
        </ng-container>
      </div>

      <div t0Example title="With Shortcuts">
        <ng-container t0Menu presentation="auto">
          <button t0MenuTrigger variant="outline" class="w-fit" aria-label="Open With Shortcuts">Open</button>
          <div t0MenuContent>
            <ng-container *t0PopupLazy>
              <span t0MenuHighlight></span>
              <div t0MenuGroup>
                <div t0MenuGroupLabel>My Account</div>
                <div t0MenuItem shortcut="mod+shift+p">Profile <span t0MenuShortcut></span></div>
                <div t0MenuItem shortcut="mod+b">Billing <span t0MenuShortcut></span></div>
                <div t0MenuItem shortcut="mod+s">Settings <span t0MenuShortcut></span></div>
                <div t0MenuItem shortcut="mod+k">Keyboard shortcuts <span t0MenuShortcut></span></div>
              </div>
              <div t0MenuSeparator></div>
              <div t0MenuItem shortcut="mod+shift+q">Log out <span t0MenuShortcut></span></div>
            </ng-container>
          </div>
        </ng-container>
      </div>

      <div t0Example title="With Submenu">
        <ng-container t0Menu presentation="auto">
          <button t0MenuTrigger variant="outline" class="w-fit" aria-label="Open With Submenu">Open</button>
          <div t0MenuContent>
            <ng-container *t0PopupLazy>
              <span t0MenuHighlight></span>
              <div t0MenuGroup>
                <div t0MenuItem>Team</div>
                <ng-container t0MenuSub>
                  <div t0MenuSubTrigger>Invite users</div>
                  <div t0MenuSubContent>
                    <span t0MenuHighlight></span>
                    <div t0MenuItem>Email</div>
                    <div t0MenuItem>Message</div>
                    <div t0MenuSeparator></div>
                    <div t0MenuItem>More...</div>
                  </div>
                </ng-container>
                <div t0MenuItem shortcut="mod+t">New Team <span t0MenuShortcut></span></div>
              </div>
            </ng-container>
          </div>
        </ng-container>
      </div>

      <div t0Example title="With Checkboxes">
        <ng-container t0Menu presentation="auto">
          <button t0MenuTrigger variant="outline" class="w-fit">Checkboxes</button>
          <div t0MenuContent class="min-w-40">
            <ng-container *t0PopupLazy>
              <span t0MenuHighlight></span>
              <div t0MenuGroup>
                <div t0MenuGroupLabel>Appearance</div>
                <div t0MenuCheckboxItem value="status-bar" [(checked)]="showStatusBar">
                  <svg lucidePanelsTopLeft />
                  Status Bar
                </div>
                <div t0MenuCheckboxItem value="activity-bar" [(checked)]="showActivityBar" disabled>
                  <svg lucideActivity />
                  Activity Bar
                </div>
                <div t0MenuCheckboxItem value="panel" [(checked)]="showPanel">
                  <svg lucidePanelLeft />
                  Panel
                </div>
              </div>
            </ng-container>
          </div>
        </ng-container>
      </div>

      <div t0Example title="Checkboxes with Icons">
        <ng-container t0Menu presentation="auto">
          <button t0MenuTrigger variant="outline" class="w-fit">Notifications</button>
          <div t0MenuContent class="min-w-56">
            <ng-container *t0PopupLazy>
              <span t0MenuHighlight></span>
              <div t0MenuGroup>
                <div t0MenuGroupLabel>Notification Preferences</div>
                <div t0MenuCheckboxItem value="email" [checked]="notifications().email" (checkedChange)="notify('email', $event)">
                  <svg lucideMail />
                  Email notifications
                </div>
                <div t0MenuCheckboxItem value="sms" [checked]="notifications().sms" (checkedChange)="notify('sms', $event)">
                  <svg lucideMessageSquare />
                  SMS notifications
                </div>
                <div t0MenuCheckboxItem value="push" [checked]="notifications().push" (checkedChange)="notify('push', $event)">
                  <svg lucideBell />
                  Push notifications
                </div>
              </div>
            </ng-container>
          </div>
        </ng-container>
      </div>

      <div t0Example title="With Radio Group">
        <ng-container t0Menu presentation="auto">
          <button t0MenuTrigger variant="outline" class="w-fit">Radio Group</button>
          <div t0MenuContent>
            <ng-container *t0PopupLazy>
              <span t0MenuHighlight></span>
              <div t0MenuGroup>
                <div t0MenuGroupLabel>Panel Position</div>
                <div t0MenuRadioGroup [(value)]="position">
                  <div t0MenuRadioItem value="top">
                    <svg lucideArrowUp />
                    Top
                  </div>
                  <div t0MenuRadioItem value="bottom">
                    <svg lucideArrowDown />
                    Bottom
                  </div>
                  <div t0MenuRadioItem value="right" disabled>
                    <svg lucideArrowRight />
                    Right
                  </div>
                </div>
              </div>
            </ng-container>
          </div>
        </ng-container>
      </div>

      <div t0Example title="Radio with Icons">
        <ng-container t0Menu presentation="auto">
          <button t0MenuTrigger variant="outline" class="w-fit">Payment Method</button>
          <div t0MenuContent class="min-w-56">
            <ng-container *t0PopupLazy>
              <span t0MenuHighlight></span>
              <div t0MenuGroup>
                <div t0MenuGroupLabel>Select Payment Method</div>
                <div t0MenuRadioGroup [(value)]="paymentMethod">
                  <div t0MenuRadioItem value="card">
                    <svg lucideCreditCard />
                    Credit Card
                  </div>
                  <div t0MenuRadioItem value="paypal">
                    <svg lucideWallet />
                    PayPal
                  </div>
                  <div t0MenuRadioItem value="bank">
                    <svg lucideBuildingComplex />
                    Bank Transfer
                  </div>
                </div>
              </div>
            </ng-container>
          </div>
        </ng-container>
      </div>

      <div t0Example title="With Destructive Items">
        <ng-container t0Menu presentation="auto">
          <button t0MenuTrigger variant="outline" class="w-fit">Actions</button>
          <div t0MenuContent>
            <ng-container *t0PopupLazy>
              <span t0MenuHighlight></span>
              <div t0MenuItem>
                <svg lucidePencil />
                Edit
              </div>
              <div t0MenuItem>
                <svg lucideShare />
                Share
              </div>
              <div t0MenuSeparator></div>
              <div t0MenuItem>
                <svg lucideArchive />
                Archive
              </div>
              <div t0MenuItem variant="destructive" data-agent-confirm="Deletes the item">
                <svg lucideTrash />
                Delete
              </div>
            </ng-container>
          </div>
        </ng-container>
      </div>

      <div t0Example title="In Dialog">
        <ng-container t0Dialog>
          <button t0DialogTrigger variant="outline">Open Dialog</button>
          <div t0DialogBackdrop></div>
          <div t0DialogContent>
            <ng-container *t0PopupLazy>
              <div t0DialogHeader>
                <h2 t0DialogTitle>Dropdown Menu Example</h2>
                <p t0DialogDescription>Click the button below to see the dropdown menu.</p>
              </div>
              <ng-container t0Menu presentation="auto">
                <button t0MenuTrigger variant="outline" class="w-fit">Open Menu</button>
                <div t0MenuContent>
                  <ng-container *t0PopupLazy>
                    <span t0MenuHighlight></span>
                    <div t0MenuItem>
                      <svg lucideCopy />
                      Copy
                    </div>
                    <div t0MenuItem>
                      <svg lucideScissors />
                      Cut
                    </div>
                    <div t0MenuItem>
                      <svg lucideClipboardPaste />
                      Paste
                    </div>
                    <div t0MenuSeparator></div>
                    <ng-container t0MenuSub>
                      <div t0MenuSubTrigger>More Options</div>
                      <div t0MenuSubContent>
                        <span t0MenuHighlight></span>
                        <div t0MenuItem>Save Page...</div>
                        <div t0MenuItem>Create Shortcut...</div>
                        <div t0MenuItem>Name Window...</div>
                        <div t0MenuSeparator></div>
                        <div t0MenuItem>Developer Tools</div>
                      </div>
                    </ng-container>
                    <div t0MenuSeparator></div>
                    <div t0MenuItem variant="destructive" data-agent-confirm="Deletes the selection">
                      <svg lucideTrash />
                      Delete
                    </div>
                  </ng-container>
                </div>
              </ng-container>
            </ng-container>
          </div>
        </ng-container>
      </div>

      <div t0Example title="With Inset">
        <ng-container t0Menu presentation="auto">
          <button t0MenuTrigger variant="outline" class="w-fit" aria-label="Open With Inset">Open</button>
          <div t0MenuContent class="w-44">
            <ng-container *t0PopupLazy>
              <span t0MenuHighlight></span>
              <div t0MenuGroup>
                <div t0MenuGroupLabel>Actions</div>
                <div t0MenuItem>
                  <svg lucideCopy />
                  Copy
                </div>
                <div t0MenuItem>
                  <svg lucideScissors />
                  Cut
                </div>
                <div t0MenuItem inset>Paste</div>
              </div>
              <div t0MenuSeparator></div>
              <div t0MenuGroup>
                <div t0MenuGroupLabel inset>Appearance</div>
                <div t0MenuCheckboxItem inset value="bookmarks" [(checked)]="showBookmarks">Bookmarks</div>
                <div t0MenuCheckboxItem inset value="urls" [(checked)]="showUrls">Full URLs</div>
              </div>
              <div t0MenuSeparator></div>
              <div t0MenuGroup>
                <div t0MenuGroupLabel inset>Theme</div>
                <div t0MenuRadioGroup [(value)]="theme">
                  <div t0MenuRadioItem inset value="light">Light</div>
                  <div t0MenuRadioItem inset value="dark">Dark</div>
                  <div t0MenuRadioItem inset value="system">System</div>
                </div>
              </div>
              <div t0MenuSeparator></div>
              <ng-container t0MenuSub>
                <div t0MenuSubTrigger inset>More Options</div>
                <div t0MenuSubContent>
                  <span t0MenuHighlight></span>
                  <div t0MenuGroup>
                    <div t0MenuItem>Save Page...</div>
                    <div t0MenuItem>Create Shortcut...</div>
                  </div>
                </div>
              </ng-container>
            </ng-container>
          </div>
        </ng-container>
      </div>
    </div>
  `,
})
export class DropdownMenuExample {
  protected readonly sides = ['start', 'left', 'top', 'bottom', 'right', 'end'] as const;

  protected readonly complexSidebar = signal(true);
  protected readonly complexStatusBar = signal(false);

  protected readonly showStatusBar = signal(true);
  protected readonly showActivityBar = signal(false);
  protected readonly showPanel = signal(false);

  protected readonly notifications = signal({ email: true, sms: false, push: true });

  protected readonly position = signal('bottom');
  protected readonly paymentMethod = signal('card');

  protected readonly showBookmarks = signal(true);
  protected readonly showUrls = signal(false);
  protected readonly theme = signal('system');

  protected notify(kind: Notification, checked: boolean): void {
    this.notifications.update((current) => ({ ...current, [kind]: checked }));
  }
}
