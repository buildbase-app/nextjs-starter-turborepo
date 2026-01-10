import "@cms/ui/styles.css";
import "./globals.css";
import type { Metadata } from "next";
import { Geist } from "next/font/google";
import { AppProviders } from "@/components/providers/AppProviders";

const geist = Geist({ subsets: ["latin"] });

export const metadata: Metadata = {
  title: "Public Showcase",
  description: "Public showcase and landing pages",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className={geist.className}>
        <AppProviders>{children}</AppProviders>
      </body>
    </html>
  );
}
