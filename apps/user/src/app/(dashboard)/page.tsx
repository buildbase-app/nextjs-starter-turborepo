"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  Users,
  Mail,
  Megaphone,
  Send,
  ArrowRight,
  CheckCircle2,
  Circle,
  LayoutTemplate,
  Settings,
  UserPlus,
  Sparkles,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@cms/ui/components/ui/card";
import { Skeleton } from "@cms/ui/components/ui/skeleton";
import { Badge } from "@cms/ui/components/ui/badge";
import { Routes } from "@/data/routes";

interface RecentCampaign {
  id: string;
  name: string;
  status: string;
  sentCount: number;
  createdAt: string;
  sentAt: string | null;
}

interface DashboardStats {
  totalContacts: number;
  totalTemplates: number;
  totalCampaigns: number;
  activeCampaigns: number;
  emailsSent: number;
  hasEmailProvider: boolean;
  recentCampaigns: RecentCampaign[];
}

const quickActions = [
  {
    title: "New Email Template",
    description: "Design a reusable layout with the visual editor.",
    icon: LayoutTemplate,
    href: Routes.emailTemplates,
    cta: "Open Templates",
    color: "bg-indigo-50 text-indigo-600 dark:bg-indigo-950 dark:text-indigo-400",
  },
  {
    title: "Create Campaign",
    description: "Send a targeted email to your contacts or lists.",
    icon: Megaphone,
    href: Routes.campaigns,
    cta: "Go to Campaigns",
    color: "bg-violet-50 text-violet-600 dark:bg-violet-950 dark:text-violet-400",
  },
  {
    title: "Add Contacts",
    description: "Import or manually add people to your audience.",
    icon: UserPlus,
    href: Routes.contacts,
    cta: "Manage Contacts",
    color: "bg-cyan-50 text-cyan-600 dark:bg-cyan-950 dark:text-cyan-400",
  },
  {
    title: "Configure Email Provider",
    description: "Connect SendGrid, Mailgun, or another SMTP provider.",
    icon: Settings,
    href: Routes.settingsEmailProviders,
    cta: "Email Settings",
    color: "bg-emerald-50 text-emerald-600 dark:bg-emerald-950 dark:text-emerald-400",
  },
];

const gettingStartedSteps = [
  { label: "Connect an email provider", href: Routes.settingsEmailProviders },
  { label: "Create your first email template", href: Routes.emailTemplates },
  { label: "Import or add contacts", href: Routes.contacts },
  { label: "Launch your first campaign", href: Routes.campaigns },
];

const metricColors = [
  {
    icon: "bg-indigo-50 text-indigo-600 dark:bg-indigo-950 dark:text-indigo-400",
    value: "text-indigo-600 dark:text-indigo-400",
  },
  {
    icon: "bg-violet-50 text-violet-600 dark:bg-violet-950 dark:text-violet-400",
    value: "text-violet-600 dark:text-violet-400",
  },
  {
    icon: "bg-amber-50 text-amber-600 dark:bg-amber-950 dark:text-amber-400",
    value: "text-amber-600 dark:text-amber-400",
  },
  {
    icon: "bg-emerald-50 text-emerald-600 dark:bg-emerald-950 dark:text-emerald-400",
    value: "text-emerald-600 dark:text-emerald-400",
  },
];

const statusConfig: Record<string, { label: string; className: string }> = {
  DRAFT: { label: "Draft", className: "bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-400" },
  SCHEDULED: { label: "Scheduled", className: "bg-blue-100 text-blue-700 dark:bg-blue-900 dark:text-blue-300" },
  SENDING: { label: "Sending", className: "bg-amber-100 text-amber-700 dark:bg-amber-900 dark:text-amber-300" },
  SENT: { label: "Sent", className: "bg-emerald-100 text-emerald-700 dark:bg-emerald-900 dark:text-emerald-300" },
  FAILED: { label: "Failed", className: "bg-red-100 text-red-700 dark:bg-red-900 dark:text-red-300" },
};

function timeAgo(dateStr: string): string {
  const diff = Date.now() - new Date(dateStr).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  if (days < 7) return `${days}d ago`;
  return new Date(dateStr).toLocaleDateString();
}

export default function HomePage() {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/dashboard/stats")
      .then(res => res.json())
      .then((data: DashboardStats) => setStats(data))
      .catch(() =>
        setStats({
          totalContacts: 0,
          totalTemplates: 0,
          totalCampaigns: 0,
          activeCampaigns: 0,
          emailsSent: 0,
          hasEmailProvider: false,
          recentCampaigns: [],
        })
      )
      .finally(() => setLoading(false));
  }, []);

  const metrics = [
    {
      title: "Total Contacts",
      value: stats?.totalContacts ?? 0,
      description: "People in your audience",
      icon: Users,
      href: Routes.contacts,
    },
    {
      title: "Email Templates",
      value: stats?.totalTemplates ?? 0,
      description: "Ready-to-use designs",
      icon: Mail,
      href: Routes.emailTemplates,
    },
    {
      title: "Active Campaigns",
      value: stats?.activeCampaigns ?? 0,
      description: "Scheduled or sending",
      icon: Megaphone,
      href: Routes.campaigns,
    },
    {
      title: "Emails Sent",
      value: stats?.emailsSent ?? 0,
      description: "All time",
      icon: Send,
      href: null,
    },
  ];

  const recentCampaigns = stats?.recentCampaigns ?? [];

  return (
    <div className="flex flex-col gap-8 p-6 lg:p-8">
      {/* Welcome Header */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-indigo-600 via-indigo-500 to-violet-600 p-6 text-white shadow-lg">
        {/* Decorative circles */}
        <div className="pointer-events-none absolute -right-8 -top-8 size-40 rounded-full bg-white/10" />
        <div className="pointer-events-none absolute -bottom-10 right-16 size-28 rounded-full bg-white/5" />

        <div className="relative flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="mb-1 flex items-center gap-2">
              <Sparkles className="size-4 text-indigo-200" />
              <span className="text-xs font-medium uppercase tracking-widest text-indigo-200">Dashboard</span>
            </div>
            <h1 className="text-2xl font-bold">Welcome back!</h1>
            <p className="mt-1 text-sm text-indigo-200">Here&apos;s what&apos;s happening with your email campaigns.</p>
          </div>
          <Link
            href={Routes.emailTemplates}
            className="inline-flex h-9 shrink-0 items-center gap-2 rounded-lg bg-white px-4 text-sm font-semibold text-indigo-600 shadow transition-all hover:bg-indigo-50 hover:shadow-md"
          >
            <Mail className="size-4" />
            Create Template
          </Link>
        </div>
      </div>

      {/* Metric Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {metrics.map((metric, i) => {
          const Icon = metric.icon;
          const colors = metricColors[i] ?? metricColors[0]!;
          const card = (
            <Card className="group transition-all hover:-translate-y-0.5 hover:shadow-md">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-muted-foreground text-sm font-medium">{metric.title}</CardTitle>
                <div className={`flex size-9 items-center justify-center rounded-lg ${colors.icon}`}>
                  <Icon className="size-4" />
                </div>
              </CardHeader>
              <CardContent>
                {loading ? (
                  <Skeleton className="h-8 w-20" />
                ) : (
                  <p className={`text-3xl font-bold ${colors.value}`}>{metric.value.toLocaleString()}</p>
                )}
                <p className="text-muted-foreground mt-1 text-xs">{metric.description}</p>
              </CardContent>
            </Card>
          );

          return metric.href ? (
            <Link key={metric.title} href={metric.href}>
              {card}
            </Link>
          ) : (
            <div key={metric.title}>{card}</div>
          );
        })}
      </div>

      {/* Quick Actions */}
      <div>
        <h2 className="mb-4 text-base font-semibold">Quick Actions</h2>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {quickActions.map(action => {
            const Icon = action.icon;
            return (
              <Link key={action.title} href={action.href}>
                <Card className="group h-full transition-all hover:-translate-y-0.5 hover:shadow-md">
                  <CardContent className="flex items-start gap-4 p-5">
                    <div className={`flex size-10 shrink-0 items-center justify-center rounded-xl ${action.color}`}>
                      <Icon className="size-5" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="font-semibold">{action.title}</p>
                      <p className="text-muted-foreground mt-0.5 text-sm">{action.description}</p>
                      <span className="text-primary mt-2 inline-flex items-center gap-1 text-xs font-medium">
                        {action.cta}
                        <ArrowRight className="size-3 transition-transform group-hover:translate-x-0.5" />
                      </span>
                    </div>
                  </CardContent>
                </Card>
              </Link>
            );
          })}
        </div>
      </div>

      {/* Getting Started + Recent Campaigns */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        {/* Getting Started Checklist */}
        <Card className="lg:col-span-2">
          <CardHeader className="pb-3">
            <div className="flex items-center gap-2">
              <div className="flex size-7 items-center justify-center rounded-md bg-indigo-50 dark:bg-indigo-950">
                <CheckCircle2 className="size-4 text-indigo-600 dark:text-indigo-400" />
              </div>
              <CardTitle className="text-base">Get Started</CardTitle>
            </div>
            <p className="text-muted-foreground text-sm">Complete these steps to start sending emails.</p>
          </CardHeader>
          <CardContent className="space-y-1">
            {gettingStartedSteps.map((step, i) => {
              const done =
                (i === 0 && (stats?.hasEmailProvider ?? false)) ||
                (i === 1 && (stats?.totalTemplates ?? 0) > 0) ||
                (i === 2 && (stats?.totalContacts ?? 0) > 0) ||
                (i === 3 && (stats?.totalCampaigns ?? 0) > 0);

              return (
                <Link
                  key={i}
                  href={step.href}
                  className="hover:bg-muted/50 group flex items-center gap-3 rounded-xl p-3 transition-colors"
                >
                  {loading ? (
                    <Skeleton className="size-5 shrink-0 rounded-full" />
                  ) : done ? (
                    <CheckCircle2 className="size-5 shrink-0 text-emerald-500" />
                  ) : (
                    <Circle className="text-muted-foreground/40 size-5 shrink-0" />
                  )}
                  <span className={`flex-1 text-sm ${done ? "text-muted-foreground line-through" : "font-medium"}`}>
                    {step.label}
                  </span>
                  {!done && (
                    <ArrowRight className="text-muted-foreground size-4 shrink-0 opacity-0 transition-all group-hover:translate-x-0.5 group-hover:opacity-100" />
                  )}
                </Link>
              );
            })}
          </CardContent>
        </Card>

        {/* Recent Campaigns */}
        <Card>
          <CardHeader className="pb-3">
            <div className="flex items-center gap-2">
              <div className="flex size-7 items-center justify-center rounded-md bg-violet-50 dark:bg-violet-950">
                <Megaphone className="size-4 text-violet-600 dark:text-violet-400" />
              </div>
              <CardTitle className="text-base">Recent Campaigns</CardTitle>
            </div>
            <p className="text-muted-foreground text-sm">Your last 5 campaigns.</p>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="space-y-3">
                {Array.from({ length: 3 }).map((_, i) => (
                  <div key={i} className="flex items-center gap-2">
                    <Skeleton className="h-4 flex-1" />
                    <Skeleton className="h-5 w-16 rounded-full" />
                  </div>
                ))}
              </div>
            ) : recentCampaigns.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-8 text-center">
                <div className="bg-muted mb-3 flex size-12 items-center justify-center rounded-full">
                  <Megaphone className="text-muted-foreground size-5" />
                </div>
                <p className="text-sm font-medium">No campaigns yet</p>
                <p className="text-muted-foreground mt-1 text-xs">Create your first campaign to get started.</p>
                <Link
                  href={Routes.campaigns}
                  className="text-primary mt-3 inline-flex items-center gap-1 text-xs font-medium"
                >
                  Go to Campaigns <ArrowRight className="size-3" />
                </Link>
              </div>
            ) : (
              <div className="space-y-1">
                {recentCampaigns.map(campaign => {
                  const cfg = (statusConfig[campaign.status] ?? statusConfig.DRAFT)!;
                  const date = campaign.sentAt ?? campaign.createdAt;
                  return (
                    <Link
                      key={campaign.id}
                      href={Routes.campaigns}
                      className="hover:bg-muted/50 flex items-start justify-between gap-2 rounded-xl p-2 transition-colors"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium">{campaign.name}</p>
                        <p className="text-muted-foreground text-xs">{timeAgo(date)}</p>
                      </div>
                      <Badge variant="secondary" className={`shrink-0 text-xs ${cfg.className}`}>
                        {cfg.label}
                      </Badge>
                    </Link>
                  );
                })}
                <Link href={Routes.campaigns} className="text-primary flex items-center gap-1 pt-2 text-xs font-medium">
                  View all campaigns <ArrowRight className="size-3" />
                </Link>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
