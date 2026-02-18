"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import Link from "next/link";
import { Routes } from "@/data/routes";

import { Logo } from "@/components/logo/Logo";

import { SiteConfig } from "@/config";
import { isProductLaunched } from "@/lib/utils/launch-status";
import { useGetStarted } from "@/hooks/use-get-started";

import { RainbowButton } from "@cms/magicui/components/rainbow-button";
import HeaderNavigationMenu from "./HeaderNavigationMenu";
import HeaderSideMenubar from "./HeaderSideMenubar";
import { ThemeToggle } from "@cms/ui/components/ui/theme-toggle";
import { cn } from "@cms/ui/lib/utils";

const Header = () => {
  const { isLogged, isLoginLoading, isLoadingCta, onGetStartedClick } = useGetStarted();
  const [isMenuOpen, setMenuOpen] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);
  const [isVisible, setIsVisible] = useState(true);
  const lastScrollYRef = useRef(0);
  const isProductLive = isProductLaunched();

  const handleScroll = useCallback(() => {
    const currentScrollY = window.scrollY;
    const scrollThreshold = 50;

    setIsScrolled(currentScrollY > 10);

    if (currentScrollY > scrollThreshold) {
      setIsVisible(currentScrollY < lastScrollYRef.current || currentScrollY < 100);
    } else {
      setIsVisible(true);
    }

    lastScrollYRef.current = currentScrollY;
  }, []);

  useEffect(() => {
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, [handleScroll]);

  return (
    <div
      className={cn(
        "header w-full flex justify-center sticky top-0 z-[11] mb-10",
        "transition-all duration-300 ease-out",
        isVisible ? "translate-y-0" : "-translate-y-full",
      )}
      id="header"
      key="header"
    >
      <div
        className={cn(
          "max-w-[1280px] w-full flex items-center justify-between px-6 rounded gap-3",
          "glass-header transition-all duration-300 ease-out",
          isScrolled
            ? "glass-header-scrolled py-3"
            : "py-4",
        )}
      >
        {/* Logo and Brand */}
        <div className="flex items-center min-w-[133px] shrink-0">
          <div
            className={cn(
              "mr-2 overflow-hidden transition-all duration-300",
              isScrolled ? "w-7 h-7" : "w-8 h-8",
            )}
          >
            <Logo />
          </div>
          <Link href={Routes.root} className="font-extrabold transition-colors duration-200 hover:text-brand-600">
            {SiteConfig.name}
          </Link>
        </div>

        {/* Desktop Navigation */}
        <div className="hidden lg:flex items-center justify-end flex-1 space-x-8 text-sm font-medium">
          <HeaderNavigationMenu isProductLive={isProductLive} />
          <RainbowButton
            size="sm"
            onClick={onGetStartedClick}
            disabled={isLoadingCta || isLoginLoading}
            progress={isLoginLoading}
          >
            {isLogged ? "Go to app" : "Get started"}
          </RainbowButton>
          <ThemeToggle />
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
