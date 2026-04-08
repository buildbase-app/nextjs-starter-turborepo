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
    title: "Audience",
    url: "#",
    items: [
      {
        title: "Contacts",
        url: Routes.contacts,
        iconName: "Users",
      },
      {
        title: "Contact Lists",
        url: Routes.contactLists,
        iconName: "List",
      },
    ],
  },
  {
    title: "Email",
    url: "#",
    items: [
      {
        title: "Email Templates",
        url: Routes.emailTemplates,
        iconName: "Mail",
      },
      {
        title: "Campaigns",
        url: Routes.campaigns,
        iconName: "Megaphone",
      },
      {
        title: "Workflows",
        url: Routes.workflows,
        iconName: "GitFork",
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
    title: "Settings",
    url: "#",
    items: [
      {
        title: "Email Providers",
        url: Routes.settingsEmailProviders,
        iconName: "Settings",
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
      {
        title: "API Keys",
        url: Routes.apiKeys,
        iconName: "KeyRound",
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
        text: "Email Builder",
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
