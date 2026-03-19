"use client";

import { useState } from "react";
import Link from "next/link";
import { Routes } from "@/data/routes";

import { Logo } from "@/components/logo/Logo";

import { SiteConfig } from "@/config";
import { isProductLaunched } from "@/lib/utils/launch-status";
import { useGetStarted } from "@/hooks/use-get-started";

import { RainbowButton } from "@cms/magicui/components/rainbow-button";
import { cn } from "@cms/ui/lib/utils";
import HeaderNavigationMenu from "./HeaderNavigationMenu";
import HeaderSideMenubar from "./HeaderSideMenubar";
import { ThemeToggle } from "@cms/ui/components/ui/theme-toggle";

const Header = () => {
  const { isLogged, isLoginLoading, isLoadingCta, onGetStartedClick } = useGetStarted();
  const [isMenuOpen, setMenuOpen] = useState(false);
  const isProductLive = isProductLaunched();

  return (
    <div
      className={cn(
        "header sticky top-0 z-[11] mb-10 flex w-full justify-center",
        "bg-background/80 backdrop-blur-xl",
        "border-border/40 border-b",
      )}
      id="header"
      key="header"
    >
      <div className="max-w-[1280px] w-full flex items-center justify-between bg-white px-6 py-4 rounded gap-3">
        {/* Logo and Brand */}
        <div className="flex min-w-[133px] shrink-0 items-center">
          <div className="mr-2.5 size-8 overflow-hidden">
            <Logo />
          </div>
          <Link href={Routes.root} className="text-foreground text-lg font-bold tracking-tight">
            {SiteConfig.name}
          </Link>
        </div>

        {/* Desktop Navigation */}
        <div className="hidden flex-1 items-center justify-end space-x-6 text-sm font-medium lg:flex">
          <HeaderNavigationMenu isProductLive={isProductLive} />
          <div className="flex items-center gap-3">
            <ThemeToggle />
            <RainbowButton
              size="sm"
              onClick={onGetStartedClick}
              disabled={isLoadingCta || isLoginLoading}
              progress={isLoginLoading}
            >
              {isLogged ? "Go to app" : "Get started"}
            </RainbowButton>
          </div>
        </div>

        <HeaderSideMenubar
          open={isMenuOpen}
          onOpenChange={setMenuOpen}
          onGetStartedClick={onGetStartedClick}
          isLoadingCta={isLoadingCta}
          isLoginLoading={isLoginLoading}
          isLogged={isLogged}
          isProductLive={isProductLive}
        />
      </div>
    </div>
  );
};

export default Header;
