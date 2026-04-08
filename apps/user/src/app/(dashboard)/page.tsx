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
import { Routes } from "@/data/routes";

interface DashboardStats {
  totalContacts: number;
  totalTemplates: number;
  totalCampaigns: number;
  activeCampaigns: number;
  emailsSent: number;
  hasEmailProvider: boolean;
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
            <CardTitle className="text-base">Recent Activity</CardTitle>
            <p className="text-muted-foreground text-sm">Your latest events.</p>
          </CardHeader>
          <CardContent>
            <div className="flex flex-col items-center justify-center py-8 text-center">
              <div className="bg-muted mb-3 flex size-10 items-center justify-center rounded-full">
                <Send className="text-muted-foreground size-5" />
              </div>
              <p className="text-sm font-medium">No activity yet</p>
              <p className="text-muted-foreground mt-1 text-xs">
                Activity will appear here once you start sending campaigns.
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
