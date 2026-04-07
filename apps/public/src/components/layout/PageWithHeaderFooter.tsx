import { Footer } from "@/components/layout/Footer";
import { NavBar } from "@/components/layout/NavBar/NavBar";

import { cn } from "@cms/ui/lib/utils";

export default function PageWithHeaderFooter({
  isContainer = true,
  children,
  noWrapper = false,
  className,
  wrapperClassName,
}: Readonly<{
  isContainer?: boolean;
  children: React.ReactNode;
  noWrapper?: boolean;
  className?: string;
  wrapperClassName?: string;
}>) {
  return (
    <div
      className={cn(
        "flex flex-col items-center justify-items-center min-h-screen font-[family-name:var(--font-geist-sans)] bg-white dark:bg-dark-surface text-slate-900 dark:text-slate-50",
        !noWrapper && "gap-10",
        wrapperClassName,
      )}
    >
      <NavBar />
      <main className="w-full flex-1 flex flex-col items-center">
        {noWrapper ? (
          children
        ) : (
          <div
            className={cn(
              isContainer
                ? "custom-container overflow-hidden"
                : "w-full max-w-[1280px]",
              className,
            )}
          >
            {children}
          </div>
        )}
      </main>
      <Footer />
    </div>
  );
}
