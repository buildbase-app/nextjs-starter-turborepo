import { env } from "@cms/env";

/**
 * TypeScript types for site configuration
 */
export interface ISiteConfig {
  // App URLs (all apps can access all URLs)
  publicAppUrl: string;
  userAppUrl: string;
  adminAppUrl: string;
  docsAppUrl: string;

  // App branding
  name: string;
  meta: {
    title: string;
    description: string;
    keywords: string[];
  };

  // Twitter/creator info
  twitter: {
    username: string;
    url: string;
  };
  creator: {
    name: string;
    url: string;
    twitter: {
      username: string;
      url: string;
    };
  };

  // Social links
  socials: {
    discordLink: string;
    twitterLink: string;
    youTubeLink: string;
  };

  // Made by info
  madeBy: {
    name: string;
    url: string;
  };

  // Support and other links
  supportEmail: string;
  signInCallbackUrl: string;
  affiliateProgramLink: string;
  affiliateStoreName: string;
  calendlyLink: string;

  // Login page configuration
  login: {
    title: string;
    description: string;
    buttonText: string;
  };
}

/**
 * Shared site configuration used across all apps
 * Contains all app URLs and shared branding information
 */
export const SiteConfig: ISiteConfig = {
  // App URLs - all apps can access all URLs
  publicAppUrl: env.NEXT_PUBLIC_PUBLIC_APP_URL || "http://localhost:3100",
  userAppUrl: env.NEXT_PUBLIC_USER_APP_URL || "http://localhost:3101",
  adminAppUrl: env.NEXT_PUBLIC_ADMIN_APP_URL || "http://localhost:3102",
  docsAppUrl: env.NEXT_PUBLIC_DOCS_APP_URL || "http://localhost:3103",

  // App branding
  name: "EmailBuilder Studio",
  meta: {
    title: "EmailBuilder Studio — Visual Drag & Drop Email Editor",
    description:
      "Build beautiful, cross-client emails with a visual drag-and-drop editor. Export as react-email components, HTML, or plain text. Open source.",
    keywords: [
      "react-email",
      "email editor",
      "drag and drop",
      "email builder",
      "email template builder",
      "react email components",
      "html email",
      "email marketing",
      "transactional email",
      "open source email editor",
    ],
  },

  // Twitter/creator info
  twitter: {
    username: "@your-nextjs-app",
    url: "https://twitter.com/your-nextjs-app",
  },
  creator: {
    name: "your-nextjs-app",
    url: env.NEXT_PUBLIC_PUBLIC_APP_URL || "",
    twitter: {
      username: "@your-nextjs-app",
      url: "https://twitter.com/your-nextjs-app",
    },
  },

  // Social links
  socials: {
    discordLink: "https://abc.com",
    twitterLink: "https://abc.com",
    youTubeLink: "https://abc.com",
  },

  // Made by info
  madeBy: {
    name: "Dharmendra Jagodana",
    url: "https://www.jagodana.com",
  },

  // Support and other links
  supportEmail: "support@company.org",
  signInCallbackUrl: "/",
  affiliateProgramLink: env.NEXT_PUBLIC_AFFILIATE_PROGRAM_LINK || "",
  affiliateStoreName: env.NEXT_PUBLIC_AFFILIATE_STORE_NAME || "",
  calendlyLink: env.NEXT_PUBLIC_BOOK_MEETING_LINK || "",

  // Login page configuration
  // Note: title and buttonText will be overridden by app-specific configs
  login: {
    title: "Welcome back to EmailBuilder Studio",
    description: "Login to your account to continue building and managing your email templates",
    buttonText: "Login",
  },
};
