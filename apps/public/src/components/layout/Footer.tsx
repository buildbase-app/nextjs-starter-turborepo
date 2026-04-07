import Link from "next/link";
import { Routes } from "@/data/routes";
import { FaDiscord, FaGithub, FaYoutube } from "react-icons/fa";
import { FaXTwitter } from "react-icons/fa6";

import { Logo } from "@/components/logo/Logo";

import { SiteConfig } from "@/config";
import { isProductLaunched } from "@/lib/utils/launch-status";

type FooterLink = {
  label: string;
  href: string;
  external?: boolean;
  requiresProductLive?: boolean;
};

const FOOTER_CONFIG: {
  navItems: Array<{
    label: string;
    links: FooterLink[];
  }>;
  socialLinks: Array<{
    name: string;
    url: string | null;
    icon: React.ComponentType<{ className?: string }>;
  }>;
  copyright: string;
} = {
  navItems: [
    {
      label: "Product",
      links: [
        { label: "Features", href: "/#features" },
        { label: "How It Works", href: "/#how-it-works" },
        { label: "Pricing", href: Routes.pricing },
        { label: "Changelog", href: Routes.changelogs, requiresProductLive: true },
      ],
    },
    {
      label: "Resources",
      links: [
        { label: "Documentation", href: Routes.docs },
        { label: "Blog", href: Routes.blogs },
        { label: "FAQs", href: Routes.faqs, requiresProductLive: true },
        { label: "Contact Us", href: Routes.contactus },
      ],
    },
    {
      label: "Company",
      links: [
        { label: "Testimonials", href: Routes.testimonials, requiresProductLive: true },
        { label: "Affiliates", href: Routes.affiliates },
        { label: "Privacy Policy", href: Routes.privacy },
        { label: "Terms of Service", href: Routes.terms },
      ],
    },
  ],
  socialLinks: [
    { name: "GitHub", url: "https://github.com/CMS-Libraries/react-email-alternative", icon: FaGithub },
    { name: "Discord", url: SiteConfig.socials.discordLink, icon: FaDiscord },
    { name: "Twitter", url: SiteConfig.socials.twitterLink, icon: FaXTwitter },
    { name: "YouTube", url: SiteConfig.socials.youTubeLink, icon: FaYoutube },
  ],
  copyright: `© ${new Date().getFullYear()} ${SiteConfig.name}. All rights reserved.`,
};

export const Footer = () => {
  const isProductLive = isProductLaunched();

  return (
    <footer
      className="w-full bg-white dark:bg-dark-surface"
      role="contentinfo"
    >
      {/* Top divider */}
      <div className="h-px w-full bg-gradient-to-r from-transparent via-slate-200 dark:via-slate-800 to-transparent" aria-hidden="true" />

      <div className="mx-auto max-w-[1280px] px-6 py-16">
        {/* Main footer grid */}
        <div className="flex flex-col justify-between gap-12 lg:flex-row">

          {/* Brand column */}
          <div className="flex max-w-xs flex-col items-start shrink-0">
            <Link href="/" className="mb-4 flex items-center gap-2.5 group" aria-label={`${SiteConfig.name} — homepage`}>
              <div className="w-8 h-8 overflow-hidden">
                <Logo />
              </div>
              <span className="text-lg font-extrabold text-slate-900 dark:text-slate-50 group-hover:text-indigo-500 transition-colors duration-200">
                {SiteConfig.name}
              </span>
            </Link>
            <p className="mb-5 text-sm leading-relaxed text-slate-500 dark:text-slate-400">
              Visual drag-and-drop email editor that outputs clean, cross-client HTML using react-email components.
            </p>

            {/* Social icons */}
            <div className="flex items-center gap-3 mb-6">
              {FOOTER_CONFIG.socialLinks.map(({ name, url, icon: Icon }) =>
                url ? (
                  <Link
                    key={name}
                    href={url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 dark:border-slate-800 text-slate-400 dark:text-slate-600 hover:border-indigo-400 hover:text-indigo-500 transition-all duration-200"
                    title={`Visit our ${name} page`}
                    aria-label={`${SiteConfig.name} on ${name}`}
                  >
                    <Icon className="h-4 w-4" />
                  </Link>
                ) : null,
              )}
            </div>

            {/* Status badge */}
            <div className="flex items-center gap-2 rounded-full border border-emerald-200 dark:border-emerald-900 bg-emerald-50 dark:bg-emerald-500/10 px-3 py-1.5">
              <span className="relative flex h-2 w-2">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500" />
              </span>
              <span className="text-xs font-medium text-emerald-700 dark:text-emerald-400">
                All systems operational
              </span>
            </div>
          </div>

          {/* Link columns */}
          <div className="flex flex-1 flex-wrap gap-8 lg:justify-end">
            {FOOTER_CONFIG.navItems.map((section) => {
              const visibleLinks = section.links.filter(
                (l) => !l.requiresProductLive || isProductLive
              );
              if (visibleLinks.length === 0) return null;
              return (
                <div key={section.label} className="flex min-w-[140px] flex-col gap-3">
                  <p className="text-xs font-bold uppercase tracking-widest text-slate-400 dark:text-slate-600">
                    {section.label}
                  </p>
                  {visibleLinks.map((link) => (
                    <Link
                      key={link.label}
                      href={link.href}
                      className="text-sm text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-50 transition-colors duration-200"
                      {...(link.external && {
                        target: "_blank",
                        rel: "noopener noreferrer",
                      })}
                    >
                      {link.label}
                    </Link>
                  ))}
                </div>
              );
            })}
          </div>
        </div>

        {/* Bottom bar */}
        <div className="mt-12 flex flex-col items-center justify-between gap-4 border-t border-slate-100 dark:border-slate-800 pt-8 sm:flex-row">
          <p className="text-xs text-slate-400 dark:text-slate-600">
            {FOOTER_CONFIG.copyright}
          </p>
          <div className="flex items-center gap-4 text-xs text-slate-400 dark:text-slate-600">
            <Link href={Routes.privacy} className="hover:text-slate-600 dark:hover:text-slate-400 transition-colors">
              Privacy
            </Link>
            <span>·</span>
            <Link href={Routes.terms} className="hover:text-slate-600 dark:hover:text-slate-400 transition-colors">
              Terms
            </Link>
            <span>·</span>
            <span>MIT License</span>
          </div>
        </div>
      </div>
    </footer>
  );
};
