import { Component } from '@angular/core';
import { ActivateAgentDialog } from './cards/activate-agent-dialog';
import { AnalyticsCard } from './cards/analytics-card';
import { AnomalyAlert } from './cards/anomaly-alert';
import { BarChartCard } from './cards/bar-chart-card';
import { BookAppointment } from './cards/book-appointment';
import { CodespacesCard } from './cards/codespaces-card';
import { ContributionsActivity } from './cards/contributions-activity';
import { Contributors } from './cards/contributors';
import { EnvironmentVariables } from './cards/environment-variables';
import { FeedbackForm } from './cards/feedback-form';
import { FileUpload } from './cards/file-upload';
import { GithubProfile } from './cards/github-profile';
import { IconPreviewGrid } from './cards/icon-preview-grid';
import { InviteTeam } from './cards/invite-team';
import { Invoice } from './cards/invoice';
import { LiveWaveform } from './cards/live-waveform';
import { NoTeamMembers } from './cards/no-team-members';
import { NotFound } from './cards/not-found';
import { ObservabilityCard } from './cards/observability-card';
import { PieChartCard } from './cards/pie-chart-card';
import { ReportBug } from './cards/report-bug';
import { ShippingAddress } from './cards/shipping-address';
import { Shortcuts } from './cards/shortcuts';
import { SkeletonLoading } from './cards/skeleton-loading';
import { SleepReport } from './cards/sleep-report';
import { StyleOverview } from './cards/style-overview';
import { TypographySpecimen } from './cards/typography-specimen';
import { UiElements } from './cards/ui-elements';
import { UsageCard } from './cards/usage-card';
import { Visitors } from './cards/visitors';
import { WeeklyFitnessSummary } from './cards/weekly-fitness-summary';

@Component({
  selector: 't0-preview',
  imports: [
    ActivateAgentDialog,
    AnalyticsCard,
    AnomalyAlert,
    BarChartCard,
    BookAppointment,
    CodespacesCard,
    ContributionsActivity,
    Contributors,
    EnvironmentVariables,
    FeedbackForm,
    FileUpload,
    GithubProfile,
    IconPreviewGrid,
    InviteTeam,
    Invoice,
    LiveWaveform,
    NoTeamMembers,
    NotFound,
    ObservabilityCard,
    PieChartCard,
    ReportBug,
    ShippingAddress,
    Shortcuts,
    SkeletonLoading,
    SleepReport,
    StyleOverview,
    TypographySpecimen,
    UiElements,
    UsageCard,
    Visitors,
    WeeklyFitnessSummary,
  ],
  template: `
    <div
      class="overflow-x-auto overflow-y-hidden bg-muted contain-[paint] [--gap:--spacing(4)] min-[100rem]:[--gap:--spacing(12)] md:[--gap:--spacing(10)] dark:bg-background"
    >
      <div class="flex w-full min-w-max justify-center">
        <div
          class="grid w-[2400px] grid-cols-7 items-start gap-(--gap) bg-muted p-(--gap) md:w-[3000px] dark:bg-background *:[div]:gap-(--gap)"
          data-slot="capture-target"
        >
          <div class="flex flex-col p-px [contain-intrinsic-size:380px_1200px] [content-visibility:auto]">
            <t0-style-overview />
            <t0-typography-specimen />
            <div class="md:hidden">
              <t0-ui-elements />
            </div>
            <t0-codespaces-card />
            <t0-invoice />
          </div>
          <div class="flex flex-col p-px [contain-intrinsic-size:380px_1200px] [content-visibility:auto]">
            <t0-icon-preview-grid />
            <div class="hidden w-full md:flex">
              <t0-ui-elements class="w-full" />
            </div>
            <t0-observability-card />
            <t0-shipping-address />
          </div>
          <div class="flex flex-col p-px [contain-intrinsic-size:380px_1200px] [content-visibility:auto]">
            <t0-environment-variables />
            <t0-bar-chart-card />
            <t0-invite-team />
            <t0-activate-agent-dialog />
          </div>
          <div class="flex flex-col p-px [contain-intrinsic-size:380px_1200px] [content-visibility:auto]">
            <t0-skeleton-loading />
            <t0-pie-chart-card />
            <t0-no-team-members />
            <t0-report-bug />
            <t0-contributors />
          </div>
          <div class="flex flex-col p-px [contain-intrinsic-size:380px_1200px] [content-visibility:auto]">
            <t0-feedback-form />
            <t0-book-appointment />
            <t0-sleep-report />
            <t0-github-profile />
          </div>
          <div class="flex flex-col p-px [contain-intrinsic-size:380px_1200px] [content-visibility:auto]">
            <t0-weekly-fitness-summary />
            <t0-file-upload />
            <t0-analytics-card />
            <t0-usage-card />
            <t0-shortcuts />
          </div>
          <div class="flex flex-col p-px [contain-intrinsic-size:380px_1200px] [content-visibility:auto]">
            <t0-anomaly-alert />
            <t0-live-waveform />
            <t0-visitors />
            <t0-contributions-activity />
            <t0-not-found />
          </div>
        </div>
      </div>
    </div>
  `,
})
export class Preview {}
