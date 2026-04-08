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
    description: "Design a reusable email layout with the visual editor.",
    icon: LayoutTemplate,
    href: Routes.emailTemplates,
    cta: "Open Templates",
  },
  {
    title: "Create Campaign",
    description: "Send a targeted email to your contacts or lists.",
    icon: Megaphone,
    href: Routes.campaigns,
    cta: "Go to Campaigns",
  },
  {
    title: "Add Contacts",
    description: "Import or manually add people to your audience.",
    icon: UserPlus,
    href: Routes.contacts,
    cta: "Manage Contacts",
  },
  {
    title: "Configure Email Provider",
    description: "Connect SendGrid, Mailgun, or another SMTP provider.",
    icon: Settings,
    href: Routes.settingsEmailProviders,
    cta: "Email Settings",
  },
];

const gettingStartedSteps = [
  { label: "Connect an email provider", href: Routes.settingsEmailProviders },
  { label: "Create your first email template", href: Routes.emailTemplates },
  { label: "Import or add contacts", href: Routes.contacts },
  { label: "Launch your first campaign", href: Routes.campaigns },
];

const statusConfig: Record<string, { label: string; className: string }> = {
  DRAFT: { label: "Draft", className: "bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300" },
  SCHEDULED: { label: "Scheduled", className: "bg-blue-100 text-blue-700 dark:bg-blue-900 dark:text-blue-300" },
  SENDING: { label: "Sending", className: "bg-yellow-100 text-yellow-700 dark:bg-yellow-900 dark:text-yellow-300" },
  SENT: { label: "Sent", className: "bg-green-100 text-green-700 dark:bg-green-900 dark:text-green-300" },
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
      <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Welcome back</h1>
          <p className="text-muted-foreground mt-0.5 text-sm">
            Here&apos;s what&apos;s happening with your email campaigns.
          </p>
        </div>
        <Link
          href={Routes.emailTemplates}
          className="bg-primary text-primary-foreground hover:bg-primary/90 inline-flex h-9 items-center gap-2 rounded-md px-4 text-sm font-medium transition-colors"
        >
          <Mail className="size-4" />
          Create Template
        </Link>
      </div>

      {/* Metric Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {metrics.map(metric => {
          const Icon = metric.icon;
          const card = (
            <Card className="transition-shadow hover:shadow-md">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">{metric.title}</CardTitle>
                <div className="bg-muted flex size-8 items-center justify-center rounded-md">
                  <Icon className="text-muted-foreground size-4" />
                </div>
              </CardHeader>
              <CardContent>
                {loading ? (
                  <Skeleton className="h-9 w-16" />
                ) : (
                  <p className="text-3xl font-bold">{metric.value.toLocaleString()}</p>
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
                <Card className="h-full transition-shadow hover:shadow-md">
                  <CardContent className="flex items-start gap-4 p-5">
                    <div className="bg-primary/10 text-primary flex size-10 shrink-0 items-center justify-center rounded-lg">
                      <Icon className="size-5" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="font-medium">{action.title}</p>
                      <p className="text-muted-foreground mt-0.5 text-sm">{action.description}</p>
                      <span className="text-primary mt-2 inline-flex items-center gap-1 text-xs font-medium">
                        {action.cta}
                        <ArrowRight className="size-3" />
                      </span>
                    </div>
                  </CardContent>
                </Card>
              </Link>
            );
          })}
        </div>
      </div>

      {/* Getting Started + Recent Activity */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        {/* Getting Started Checklist */}
        <Card className="lg:col-span-2">
          <CardHeader className="pb-3">
            <CardTitle className="text-base">Get Started</CardTitle>
            <p className="text-muted-foreground text-sm">Complete these steps to start sending emails.</p>
          </CardHeader>
          <CardContent className="space-y-3">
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
                  className="hover:bg-muted/50 flex items-center gap-3 rounded-lg p-2 transition-colors"
                >
                  {loading ? (
                    <Skeleton className="size-5 shrink-0 rounded-full" />
                  ) : done ? (
                    <CheckCircle2 className="size-5 shrink-0 text-green-500" />
                  ) : (
                    <Circle className="text-muted-foreground size-5 shrink-0" />
                  )}
                  <span className={`text-sm ${done ? "text-muted-foreground line-through" : "font-medium"}`}>
                    {step.label}
                  </span>
                  <ArrowRight className="text-muted-foreground ml-auto size-4 shrink-0" />
                </Link>
              );
            })}
          </CardContent>
        </Card>

        {/* Recent Activity */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base">Recent Campaigns</CardTitle>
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
                <div className="bg-muted mb-3 flex size-10 items-center justify-center rounded-full">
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
              <div className="space-y-3">
                {recentCampaigns.map(campaign => {
                  const cfg = statusConfig[campaign.status] ?? statusConfig.DRAFT;
                  const date = campaign.sentAt ?? campaign.createdAt;
                  return (
                    <Link
                      key={campaign.id}
                      href={Routes.campaigns}
                      className="hover:bg-muted/50 flex items-start justify-between gap-2 rounded-lg p-1.5 transition-colors"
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
                <Link href={Routes.campaigns} className="text-primary flex items-center gap-1 pt-1 text-xs font-medium">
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
