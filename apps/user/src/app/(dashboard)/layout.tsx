import { withServerAuth } from "@cms/helpers/hoc/withServerAuth";
import { APP_ROLES } from "@cms/database/user";
import { Routes } from "@/data/routes";
import { DashboardConfigProvider } from "@cms/components";

const menuItemsConfig = [
  {
    title: "Overview",
    url: "#",
    items: [
      {
        title: "Dashboard",
        url: Routes.dashboard,
        iconName: "LayoutDashboard",
      },
    ],
  },
  {
    title: "Content",
    url: "#",
    items: [
      {
        title: "Media Library",
        url: Routes.assets,
        iconName: "Image",
      },
    ],
  },
  {
    title: "Short Links",
    url: "#",
    items: [
      {
        title: "Links",
        url: Routes.links,
        iconName: "Link",
      },
      {
        title: "Analytics",
        url: Routes.analytics,
        iconName: "BarChart3",
      },
      {
        title: "Customers",
        url: Routes.customers,
        iconName: "Users",
      },
      {
        title: "Domains",
        url: Routes.domains,
        iconName: "Globe",
      },
      {
        title: "Webhooks",
        url: Routes.webhooks,
        iconName: "Webhook",
      },
      {
        title: "UTM Templates",
        url: Routes.utmTemplates,
        iconName: "FileText",
      },
    ],
  },
  {
    title: "Account",
    url: "#",
    items: [
      {
        title: "Profile",
        url: Routes.profile,
        iconName: "User",
      },
    ],
  },
];

async function ProtectedLayout({ children }: { children: React.ReactNode }) {
  return (
    <DashboardConfigProvider
      menuItemsConfig={menuItemsConfig}
      breadcrumbExcludeSegments={[Routes.dashboard]}
      brand={{
        text: "User",
        href: Routes.dashboard,
      }}
      profileRoute={Routes.profile}
      excludeRoutes={[Routes.login]}
      showTeamSwitcher={true}
    >
      {children}
    </DashboardConfigProvider>
  );
}

// Apply auth protection to all routes in this group
// Allow both USER and ADMIN roles - admins should also be able to access the user dashboard
export default withServerAuth(ProtectedLayout, {
  redirectTo: Routes.login,
  allowedRoles: [APP_ROLES.USER, APP_ROLES.ADMIN],
});
