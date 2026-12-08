import { Component, signal } from '@angular/core';
import {
  LucideBell,
  LucideCircleQuestionMark,
  LucideCreditCard,
  LucideDownload,
  LucideEllipsis,
  LucideEye,
  LucideFile,
  LucideFileCode,
  LucideFileText,
  LucideFolder,
  LucideFolderOpen,
  LucideFolderSearch,
  LucideKeyboard,
  LucideLanguages,
  LucideLogOut,
  LucideMail,
  LucideMonitor,
  LucideMoon,
  LucidePalette,
  LucidePanelsTopLeft,
  LucideSave,
  LucideSettings,
  LucideShield,
  LucideSun,
  LucideUser,
} from '@lucide/angular';
import { PopupLazy } from '@/lib/popup';
import {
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
} from '@/components/ui/dropdown-menu/dropdown-menu';

@Component({
  selector: 'docs-dropdown-menu-complex-demo',
  imports: [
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
    PopupLazy,
    LucideBell,
    LucideCircleQuestionMark,
    LucideCreditCard,
    LucideDownload,
    LucideEllipsis,
    LucideEye,
    LucideFile,
    LucideFileCode,
    LucideFileText,
    LucideFolder,
    LucideFolderOpen,
    LucideFolderSearch,
    LucideKeyboard,
    LucideLanguages,
    LucideLogOut,
    LucideMail,
    LucideMonitor,
    LucideMoon,
    LucidePalette,
    LucidePanelsTopLeft,
    LucideSave,
    LucideSettings,
    LucideShield,
    LucideSun,
    LucideUser,
  ],
  template: `
    <ng-container t0Menu>
      <button t0MenuTrigger variant="outline">Complex Menu</button>
      <div t0MenuContent class="w-44">
        <ng-container *t0PopupLazy>
          <div t0MenuGroup>
            <div t0MenuGroupLabel>File</div>
            <div t0MenuItem value="new-file" shortcut="mod+n"><svg lucideFile /> New File <span t0MenuShortcut></span></div>
            <div t0MenuItem value="new-folder" shortcut="mod+shift+n">
              <svg lucideFolder /> New Folder <span t0MenuShortcut></span>
            </div>
            <ng-container t0MenuSub>
              <div t0MenuSubTrigger><svg lucideFolderOpen /> Open Recent</div>
              <div t0MenuSubContent>
                <div t0MenuGroup>
                  <div t0MenuGroupLabel>Recent Projects</div>
                  <div t0MenuItem value="project-alpha"><svg lucideFileCode /> Project Alpha</div>
                  <div t0MenuItem value="project-beta"><svg lucideFileCode /> Project Beta</div>
                  <ng-container t0MenuSub>
                    <div t0MenuSubTrigger><svg lucideEllipsis /> More Projects</div>
                    <div t0MenuSubContent>
                      <div t0MenuItem value="project-gamma"><svg lucideFileCode /> Project Gamma</div>
                      <div t0MenuItem value="project-delta"><svg lucideFileCode /> Project Delta</div>
                    </div>
                  </ng-container>
                </div>
                <div t0MenuSeparator></div>
                <div t0MenuGroup>
                  <div t0MenuItem value="browse"><svg lucideFolderSearch /> Browse...</div>
                </div>
              </div>
            </ng-container>
            <div t0MenuSeparator></div>
            <div t0MenuItem value="save" shortcut="mod+s"><svg lucideSave /> Save <span t0MenuShortcut></span></div>
            <div t0MenuItem value="export" shortcut="mod+shift+e">
              <svg lucideDownload /> Export <span t0MenuShortcut></span>
            </div>
          </div>
          <div t0MenuSeparator></div>
          <div t0MenuGroup>
            <div t0MenuGroupLabel>View</div>
            <div t0MenuCheckboxItem value="sidebar" [(checked)]="showSidebar"><svg lucideEye /> Show Sidebar</div>
            <div t0MenuCheckboxItem value="status-bar" [(checked)]="showStatusBar">
              <svg lucidePanelsTopLeft /> Show Status Bar
            </div>
            <ng-container t0MenuSub>
              <div t0MenuSubTrigger><svg lucidePalette /> Theme</div>
              <div t0MenuSubContent>
                <div t0MenuRadioGroup [(value)]="theme">
                  <div t0MenuGroupLabel>Appearance</div>
                  <div t0MenuRadioItem value="light"><svg lucideSun /> Light</div>
                  <div t0MenuRadioItem value="dark"><svg lucideMoon /> Dark</div>
                  <div t0MenuRadioItem value="system"><svg lucideMonitor /> System</div>
                </div>
              </div>
            </ng-container>
          </div>
          <div t0MenuSeparator></div>
          <div t0MenuGroup>
            <div t0MenuGroupLabel>Account</div>
            <div t0MenuItem value="profile" shortcut="mod+shift+p"><svg lucideUser /> Profile <span t0MenuShortcut></span></div>
            <div t0MenuItem value="billing"><svg lucideCreditCard /> Billing</div>
            <ng-container t0MenuSub>
              <div t0MenuSubTrigger><svg lucideSettings /> Settings</div>
              <div t0MenuSubContent>
                <div t0MenuGroup>
                  <div t0MenuGroupLabel>Preferences</div>
                  <div t0MenuItem value="keyboard-shortcuts"><svg lucideKeyboard /> Keyboard Shortcuts</div>
                  <div t0MenuItem value="language"><svg lucideLanguages /> Language</div>
                  <ng-container t0MenuSub>
                    <div t0MenuSubTrigger><svg lucideBell /> Notifications</div>
                    <div t0MenuSubContent>
                      <div t0MenuGroup>
                        <div t0MenuGroupLabel>Notification Types</div>
                        <div t0MenuCheckboxItem value="push" [(checked)]="pushNotifications">
                          <svg lucideBell /> Push Notifications
                        </div>
                        <div t0MenuCheckboxItem value="email" [(checked)]="emailNotifications">
                          <svg lucideMail /> Email Notifications
                        </div>
                      </div>
                    </div>
                  </ng-container>
                </div>
                <div t0MenuSeparator></div>
                <div t0MenuGroup>
                  <div t0MenuItem value="privacy"><svg lucideShield /> Privacy &amp; Security</div>
                </div>
              </div>
            </ng-container>
          </div>
          <div t0MenuSeparator></div>
          <div t0MenuGroup>
            <div t0MenuItem value="help"><svg lucideCircleQuestionMark /> Help &amp; Support</div>
            <div t0MenuItem value="documentation"><svg lucideFileText /> Documentation</div>
          </div>
          <div t0MenuSeparator></div>
          <div t0MenuGroup>
            <div
              t0MenuItem
              value="sign-out"
              variant="destructive"
              shortcut="mod+shift+q"
              data-agent-confirm="Signs you out of your account"
            >
              <svg lucideLogOut /> Sign Out <span t0MenuShortcut></span>
            </div>
          </div>
        </ng-container>
      </div>
    </ng-container>
  `,
})
export class DropdownMenuComplexDemo {
  protected readonly showSidebar = signal(true);
  protected readonly showStatusBar = signal(false);
  protected readonly pushNotifications = signal(true);
  protected readonly emailNotifications = signal(true);
  protected readonly theme = signal('light');
}
