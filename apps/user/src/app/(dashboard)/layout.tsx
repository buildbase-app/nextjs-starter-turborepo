import { withServerAuth } from "@cms/helpers/hoc/withServerAuth";
import { APP_ROLES } from "@cms/database/user";
import { Routes } from "@/data/routes";
import { DashboardConfigProvider } from "@cms/components";
import { NotificationBell } from "@/components/notifications";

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
      {
        title: "Projects",
        url: Routes.projects,
        iconName: "FolderKanban",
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
      headerActions={<NotificationBell />}
    >
      {children}
    </DashboardConfigProvider>
  );
}

// Apply auth protection to all routes in this group
export default withServerAuth(ProtectedLayout, {
  redirectTo: Routes.login,
  allowedRoles: [APP_ROLES.USER],
});
