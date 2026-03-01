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
        { label: "Pricing", href: Routes.pricing },
        { label: "Documentation", href: Routes.docs },
        { label: "Blog", href: Routes.blogs },
      ],
    },
    {
      label: "Resources",
      links: [
        { label: "FAQs", href: Routes.faqs, requiresProductLive: true },
        { label: "Contact Us", href: Routes.contactus },
        {
          label: "Testimonials",
          href: Routes.testimonials,
          requiresProductLive: true,
        },
        {
          label: "Changelog",
          href: Routes.changelogs,
          requiresProductLive: true,
        },
      ],
    },
    {
      label: "Legal",
      links: [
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
    <footer className="border-border/40 mt-16 border-t">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:py-16">
        <div className="flex flex-col gap-12 lg:flex-row lg:gap-16">
          {/* Brand column */}
          <div className="flex max-w-xs flex-col">
            <div className="mb-3 flex items-center gap-2.5">
              <div className="size-8 overflow-hidden">
                <Logo />
              </div>
              <span className="text-foreground text-lg font-bold tracking-tight">{SiteConfig.name}</span>
            </div>
            <p className="text-muted-foreground mb-6 text-sm leading-relaxed">
              Visual drag-and-drop email editor that outputs clean, cross-client HTML using react-email components. Open
              source.
            </p>
            <div className="flex items-center gap-3">
              {FOOTER_CONFIG.socialLinks.map(({ name, url, icon: Icon }) =>
                url ? (
                  <Link
                    key={name}
                    href={url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-muted-foreground hover:text-foreground transition-colors"
                    title={name}
                  >
                    <Icon className="size-5" />
                  </Link>
                ) : null,
              )}
            </div>
          </div>

          {/* Link columns */}
          <div className="flex flex-1 flex-wrap gap-8 sm:gap-12">
            {FOOTER_CONFIG.navItems.map((section) =>
              section.links.length === 0 ? null : (
                <div key={section.label} className="min-w-[140px] flex-1">
                  <p className="text-foreground mb-4 text-sm font-semibold">{section.label}</p>
                  <ul className="space-y-2.5">
                    {section.links.map((link: FooterLink) => {
                      const { label, href, external, requiresProductLive } = link;
                      return requiresProductLive && !isProductLive ? null : (
                        <li key={label}>
                          <Link
                            href={href}
                            className="text-muted-foreground hover:text-foreground text-sm transition-colors"
                            {...(external && {
                              target: "_blank",
                              rel: "noopener noreferrer",
                            })}
                          >
                            {label}
                          </Link>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              ),
            )}
          </div>
        </div>

        {/* Bottom bar */}
        <div className="border-border/40 mt-12 border-t pt-6">
          <p className="text-muted-foreground text-center text-xs">{FOOTER_CONFIG.copyright}</p>
        </div>
      </div>
    </footer>
  );
};
