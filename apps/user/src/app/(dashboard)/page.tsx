"use client";

import { LayoutDashboard, Image as ImageIcon, User, ArrowRight } from "lucide-react";
import { MotionWrapper } from "@cms/ui/components/ui/motion-wrapper";

const quickActions = [
  {
    title: "Dashboard Overview",
    description: "View your analytics and recent activity",
    icon: LayoutDashboard,
    href: "#",
    color: "from-blue-500/10 to-blue-600/5",
  },
  {
    title: "Media Library",
    description: "Manage your images, videos, and files",
    icon: ImageIcon,
    href: "#",
    color: "from-emerald-500/10 to-emerald-600/5",
  },
  {
    title: "Profile Settings",
    description: "Update your account and preferences",
    icon: User,
    href: "#",
    color: "from-violet-500/10 to-violet-600/5",
  },
];

const HomePage = () => {
  return (
    <div className="container mx-auto px-4 py-8">
      <div className="mx-auto max-w-4xl space-y-8">
        {/* Welcome Header */}
        <MotionWrapper preset="slideUp" duration={0.5} delay={0}>
          <div className="space-y-2">
            <h1 className="text-3xl font-bold tracking-tight">Welcome back</h1>
            <p className="text-muted-foreground text-lg">
              Here&apos;s an overview of your workspace. Pick up where you left off.
            </p>
          </div>
        </MotionWrapper>

        {/* Quick Action Cards */}
        <MotionWrapper preset="slideUp" duration={0.5} delay={0.1}>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {quickActions.map((action, index) => (
              <MotionWrapper key={action.title} preset="fadeIn" duration={0.4} delay={0.15 + index * 0.08}>
                <a
                  href={action.href}
                  className="border-border/60 bg-card hover:border-border group relative flex flex-col gap-3 rounded-xl border p-5 transition-all duration-300 hover:-translate-y-0.5 hover:shadow-md"
                >
                  <div
                    className={`pointer-events-none absolute inset-0 rounded-xl bg-gradient-to-br ${action.color} opacity-0 transition-opacity duration-300 group-hover:opacity-100`}
                  />
                  <div className="relative flex items-center justify-between">
                    <action.icon className="text-muted-foreground group-hover:text-foreground size-5 transition-colors duration-200" />
                    <ArrowRight className="size-4 opacity-0 transition-all duration-300 group-hover:translate-x-0.5 group-hover:opacity-50" />
                  </div>
                  <div className="relative space-y-1">
                    <h3 className="font-semibold">{action.title}</h3>
                    <p className="text-muted-foreground text-sm">{action.description}</p>
                  </div>
                </a>
              </MotionWrapper>
            ))}
          </div>
        </MotionWrapper>

        {/* Stats placeholder */}
        <MotionWrapper preset="slideUp" duration={0.5} delay={0.25}>
          <div className="grid gap-4 sm:grid-cols-3">
            {[
              { label: "Total Views", value: "0" },
              { label: "Total Assets", value: "0" },
              { label: "Storage Used", value: "0 MB" },
            ].map(stat => (
              <div
                key={stat.label}
                className="border-border/60 bg-card hover:border-border rounded-xl border p-5 transition-all duration-300 hover:shadow-sm"
              >
                <p className="text-muted-foreground text-sm">{stat.label}</p>
                <p className="mt-1 text-2xl font-bold tracking-tight">{stat.value}</p>
              </div>
            ))}
          </div>
        </MotionWrapper>
      </div>
    </div>
  );
};

export default HomePage;
