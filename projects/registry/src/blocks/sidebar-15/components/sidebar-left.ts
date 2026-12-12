import { Component } from '@angular/core';
import {
  LucideAudioWaveform,
  LucideBlocks,
  LucideCalendar,
  LucideCommand,
  LucideDynamicIcon,
  LucideHouse,
  LucideInbox,
  LucideMessageCircleQuestionMark,
  LucideSearch,
  LucideSettings2,
  LucideSparkles,
  LucideTrash2,
} from '@lucide/angular';
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuBadge,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarRail,
} from '@/components/ui/sidebar/sidebar';
import { NavFavorites } from './nav-favorites';
import { NavWorkspaces } from './nav-workspaces';
import { TeamSwitcher } from './team-switcher';

// This is sample data.
const data = {
  teams: [
    { name: 'Acme Inc', logo: LucideCommand, plan: 'Enterprise' },
    { name: 'Acme Corp.', logo: LucideAudioWaveform, plan: 'Startup' },
    { name: 'Evil Corp.', logo: LucideCommand, plan: 'Free' },
  ],
  navMain: [
    { title: 'Search', url: '#', icon: LucideSearch },
    { title: 'Ask AI', url: '#', icon: LucideSparkles },
    { title: 'Home', url: '#', icon: LucideHouse, isActive: true },
    { title: 'Inbox', url: '#', icon: LucideInbox, badge: '10' },
  ],
  navSecondary: [
    { title: 'Calendar', url: '#', icon: LucideCalendar },
    { title: 'Settings', url: '#', icon: LucideSettings2 },
    { title: 'Templates', url: '#', icon: LucideBlocks },
    { title: 'Trash', url: '#', icon: LucideTrash2 },
    { title: 'Help', url: '#', icon: LucideMessageCircleQuestionMark },
  ] as { title: string; url: string; icon: typeof LucideCalendar; badge?: string }[],
  favorites: [
    { name: 'Project Management & Task Tracking', url: '#', emoji: '📊' },
    { name: 'Family Recipe Collection & Meal Planning', url: '#', emoji: '🍳' },
    { name: 'Fitness Tracker & Workout Routines', url: '#', emoji: '💪' },
    { name: 'Book Notes & Reading List', url: '#', emoji: '📚' },
    { name: 'Sustainable Gardening Tips & Plant Care', url: '#', emoji: '🌱' },
    { name: 'Language Learning Progress & Resources', url: '#', emoji: '🗣️' },
    { name: 'Home Renovation Ideas & Budget Tracker', url: '#', emoji: '🏠' },
    { name: 'Personal Finance & Investment Portfolio', url: '#', emoji: '💰' },
    { name: 'Movie & TV Show Watchlist with Reviews', url: '#', emoji: '🎬' },
    { name: 'Daily Habit Tracker & Goal Setting', url: '#', emoji: '✅' },
  ],
  workspaces: [
    {
      name: 'Personal Life Management',
      emoji: '🏠',
      pages: [
        { name: 'Daily Journal & Reflection', url: '#', emoji: '📔' },
        { name: 'Health & Wellness Tracker', url: '#', emoji: '🍏' },
        { name: 'Personal Growth & Learning Goals', url: '#', emoji: '🌟' },
      ],
    },
    {
      name: 'Professional Development',
      emoji: '💼',
      pages: [
        { name: 'Career Objectives & Milestones', url: '#', emoji: '🎯' },
        { name: 'Skill Acquisition & Training Log', url: '#', emoji: '🧠' },
        { name: 'Networking Contacts & Events', url: '#', emoji: '🤝' },
      ],
    },
    {
      name: 'Creative Projects',
      emoji: '🎨',
      pages: [
        { name: 'Writing Ideas & Story Outlines', url: '#', emoji: '✍️' },
        { name: 'Art & Design Portfolio', url: '#', emoji: '🖼️' },
        { name: 'Music Composition & Practice Log', url: '#', emoji: '🎵' },
      ],
    },
    {
      name: 'Home Management',
      emoji: '🏡',
      pages: [
        { name: 'Household Budget & Expense Tracking', url: '#', emoji: '💰' },
        { name: 'Home Maintenance Schedule & Tasks', url: '#', emoji: '🔧' },
        { name: 'Family Calendar & Event Planning', url: '#', emoji: '📅' },
      ],
    },
    {
      name: 'Travel & Adventure',
      emoji: '🧳',
      pages: [
        { name: 'Trip Planning & Itineraries', url: '#', emoji: '🗺️' },
        { name: 'Travel Bucket List & Inspiration', url: '#', emoji: '🌎' },
        { name: 'Travel Journal & Photo Gallery', url: '#', emoji: '📸' },
      ],
    },
  ],
};

// shadcn's NavMain and NavSecondary are a menu each, written inline here. NavMain draws no badge,
// so the Inbox count shows nowhere, as in shadcn.
@Component({
  selector: 't0-sidebar-left',
  imports: [
    LucideDynamicIcon,
    NavFavorites,
    NavWorkspaces,
    Sidebar,
    SidebarContent,
    SidebarGroup,
    SidebarGroupContent,
    SidebarHeader,
    SidebarMenu,
    SidebarMenuBadge,
    SidebarMenuButton,
    SidebarMenuItem,
    SidebarRail,
    TeamSwitcher,
  ],
  host: { class: 'contents' },
  template: `
    <aside t0Sidebar containerClass="border-r-0" aria-label="Workspace">
      <div t0SidebarHeader>
        <t0-team-switcher [teams]="data.teams" />
        <ul t0SidebarMenu>
          @for (item of data.navMain; track item.title) {
            <li t0SidebarMenuItem>
              <a t0SidebarMenuButton [href]="item.url" [isActive]="item.isActive ?? false">
                <svg [lucideIcon]="item.icon" />
                <span>{{ item.title }}</span>
              </a>
            </li>
          }
        </ul>
      </div>
      <div t0SidebarContent>
        <t0-nav-favorites [favorites]="data.favorites" />
        <t0-nav-workspaces [workspaces]="data.workspaces" />
        <div t0SidebarGroup class="mt-auto">
          <div t0SidebarGroupContent>
            <ul t0SidebarMenu>
              @for (item of data.navSecondary; track item.title) {
                <li t0SidebarMenuItem>
                  <a t0SidebarMenuButton [href]="item.url">
                    <svg [lucideIcon]="item.icon" />
                    <span>{{ item.title }}</span>
                  </a>
                  @if (item.badge) {
                    <div t0SidebarMenuBadge>{{ item.badge }}</div>
                  }
                </li>
              }
            </ul>
          </div>
        </div>
      </div>
      <button t0SidebarRail></button>
    </aside>
  `,
})
export class SidebarLeft {
  protected readonly data = data;
}
