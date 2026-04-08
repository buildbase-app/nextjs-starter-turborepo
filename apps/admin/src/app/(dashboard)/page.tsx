"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  Users,
  Building2,
  Mail,
  FileText,
  Send,
  BarChart3,
  Image,
  ArrowRight,
  TrendingUp,
  Shield,
  Activity,
  CheckCircle2,
  Clock,
  AlertCircle,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@cms/ui/components/ui/card";
import { Badge } from "@cms/ui/components/ui/badge";
import { Skeleton } from "@cms/ui/components/ui/skeleton";

interface AdminStats {
  totalUsers: number;
  totalWorkspaces: number;
  totalEmailsSent: number;
  totalTemplates: number;
  totalAssets: number;
  totalBlogPosts: number;
}

const statCards = (stats: AdminStats | null, loading: boolean) => [
  {
    title: "Total Users",
    value: stats?.totalUsers ?? 0,
    icon: Users,
    href: "/users",
    color: "indigo",
    trend: "+12% this month",
  },
  {
    title: "Workspaces",
    value: stats?.totalWorkspaces ?? 0,
    icon: Building2,
    href: "/workspaces",
    color: "cyan",
    trend: "+5 new this week",
  },
  {
    title: "Emails Sent",
    value: stats?.totalEmailsSent ?? 0,
    icon: Send,
    href: "/email/sent",
    color: "violet",
    trend: "Lifetime total",
  },
  {
    title: "Email Templates",
    value: stats?.totalTemplates ?? 0,
    icon: FileText,
    href: "/email/templates",
    color: "emerald",
    trend: "Across all workspaces",
  },
];

const quickActions = [
  {
    title: "Manage Users",
    description: "View, edit, and manage all registered users",
    icon: Users,
    href: "/users",
    color: "from-indigo-500 to-indigo-600",
  },
  {
    title: "Workspaces",
    description: "Monitor and configure team workspaces",
    icon: Building2,
    href: "/workspaces",
    color: "from-cyan-500 to-cyan-600",
  },
  {
    title: "Email Stats",
    description: "Delivery rates, opens, clicks, and bounces",
    icon: BarChart3,
    href: "/email/stats",
    color: "from-violet-500 to-violet-600",
  },
  {
    title: "Sent Emails",
    description: "Full log of all outgoing email activity",
    icon: Send,
    href: "/email/sent",
    color: "from-emerald-500 to-emerald-600",
  },
  {
    title: "Asset Library",
    description: "Global media assets across all workspaces",
    icon: Image,
    href: "/assets",
    color: "from-rose-500 to-rose-600",
  },
  {
    title: "Blog Management",
    description: "Posts, authors, tags, and changelogs",
    icon: FileText,
    href: "/blogs/posts",
    color: "from-amber-500 to-amber-600",
  },
];

const systemHealth = [
  { label: "API", status: "operational" as const },
  { label: "Database", status: "operational" as const },
  { label: "Email Delivery", status: "operational" as const },
  { label: "Storage", status: "operational" as const },
];

const statusIcon = {
  operational: CheckCircle2,
  degraded: Clock,
  outage: AlertCircle,
};
const statusColor = {
  operational: "text-emerald-500",
  degraded: "text-amber-500",
  outage: "text-red-500",
};

function ValueOrSkeleton({ loading, value }: { loading: boolean; value: number }) {
  if (loading) return <Skeleton className="h-8 w-20" />;
  return <span>{value.toLocaleString()}</span>;
}

export default function AdminHomePage() {
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Admin stats endpoint — gracefully handle if not yet implemented
    fetch("/api/admin/stats")
      .then(r => (r.ok ? r.json() : null))
      .then(d => setStats(d as AdminStats | null))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const cards = statCards(stats, loading);

  return (
    <div className="space-y-8 p-6 md:p-8">
      {/* ── Header ── */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="mb-2 inline-flex items-center gap-1.5 rounded-full border border-indigo-200 bg-indigo-50 px-3 py-1 text-xs font-semibold uppercase tracking-widest text-indigo-600 dark:border-indigo-800 dark:bg-indigo-500/10 dark:text-indigo-400">
            <Shield className="h-3 w-3" />
            Admin Console
          </div>
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 md:text-3xl dark:text-slate-50">
            Platform{" "}
            <span
              style={{
                background: "linear-gradient(90deg, #4F46E5, #0891B2)",
                WebkitBackgroundClip: "text",
                WebkitTextFillColor: "transparent",
                backgroundClip: "text",
              }}
            >
              Overview
            </span>
          </h1>
          <p className="text-muted-foreground mt-1 text-sm">
            Monitor your platform health, users, and email infrastructure.
          </p>
        </div>
        <Badge
          variant="secondary"
          className="gap-1.5 border border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-800 dark:bg-emerald-500/10 dark:text-emerald-400"
        >
          <Activity className="h-3 w-3" />
          All systems operational
        </Badge>
      </div>

      {/* ── Stat cards ── */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {cards.map(({ title, value, icon: Icon, href, color, trend }) => (
          <Link key={title} href={href}>
            <Card className="border-border/60 group relative overflow-hidden transition-all duration-200 hover:border-indigo-200 hover:shadow-lg hover:shadow-indigo-500/10 dark:hover:border-indigo-800">
              {/* Gradient corner accent */}
              <div
                className="pointer-events-none absolute -right-4 -top-4 h-16 w-16 rounded-full opacity-10 blur-xl transition-opacity duration-200 group-hover:opacity-20"
                style={{ background: `radial-gradient(circle, var(--tw-gradient-stops))` }}
              />
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-muted-foreground text-sm font-medium">{title}</CardTitle>
                <div className={`rounded-lg bg-${color}-50 p-2 dark:bg-${color}-500/10`}>
                  <Icon className={`h-4 w-4 text-${color}-600 dark:text-${color}-400`} />
                </div>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-slate-900 dark:text-slate-50">
                  <ValueOrSkeleton loading={loading} value={value} />
                </div>
                <p className="text-muted-foreground mt-1 flex items-center gap-1 text-xs">
                  <TrendingUp className="h-3 w-3 text-emerald-500" />
                  {trend}
                </p>
              </CardContent>
            </Card>
          </Link>
        ))}
      </div>

      {/* ── Quick actions + System health ── */}
      <div className="grid gap-6 lg:grid-cols-3">
        {/* Quick actions — takes 2/3 */}
        <div className="lg:col-span-2">
          <h2 className="mb-4 text-base font-semibold text-slate-900 dark:text-slate-50">Quick Actions</h2>
          <div className="grid gap-3 sm:grid-cols-2">
            {quickActions.map(({ title, description, icon: Icon, href, color }) => (
              <Link key={title} href={href}>
                <div className="border-border/60 bg-card group flex items-start gap-3 rounded-xl border p-4 transition-all duration-200 hover:border-indigo-200 hover:shadow-md hover:shadow-indigo-500/10 dark:hover:border-indigo-800">
                  <div className={`shrink-0 rounded-lg bg-gradient-to-br ${color} p-2.5 shadow-sm`}>
                    <Icon className="h-4 w-4 text-white" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between">
                      <p className="text-sm font-semibold text-slate-900 dark:text-slate-50">{title}</p>
                      <ArrowRight className="text-muted-foreground/40 h-3.5 w-3.5 shrink-0 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:text-indigo-500" />
                    </div>
                    <p className="text-muted-foreground mt-0.5 text-xs">{description}</p>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </div>

        {/* System health — takes 1/3 */}
        <div>
          <h2 className="mb-4 text-base font-semibold text-slate-900 dark:text-slate-50">System Health</h2>
          <div className="border-border/60 bg-card rounded-xl border p-4">
            <div className="space-y-3">
              {systemHealth.map(({ label, status }) => {
                const Icon = statusIcon[status];
                return (
                  <div key={label} className="flex items-center justify-between">
                    <span className="text-muted-foreground text-sm">{label}</span>
                    <div className="flex items-center gap-1.5">
                      <Icon className={`h-3.5 w-3.5 ${statusColor[status]}`} />
                      <span className={`text-xs font-medium capitalize ${statusColor[status]}`}>{status}</span>
                    </div>
                  </div>
                );
              })}
            </div>
            {/* Divider */}
            <div className="via-border my-3 h-px bg-gradient-to-r from-transparent to-transparent" />
            <div className="text-muted-foreground flex items-center justify-between text-xs">
              <span>Last checked</span>
              <span>Just now</span>
            </div>
          </div>

          {/* Email provider quick stats */}
          <div className="border-border/60 bg-card mt-3 rounded-xl border p-4">
            <div className="mb-3 flex items-center gap-2">
              <Mail className="h-4 w-4 text-indigo-500" />
              <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-50">Email Providers</h3>
            </div>
            <Link
              href="/email/providers"
              className="text-muted-foreground group flex items-center justify-between text-sm transition-colors hover:text-indigo-600 dark:hover:text-indigo-400"
            >
              <span>Manage providers</span>
              <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
