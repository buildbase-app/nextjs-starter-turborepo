import { Metadata } from "next";
import { Routes } from "@/data/routes";
import { SiteConfig } from "@/config";

import PageWithHeaderFooter from "@/components/layout/PageWithHeaderFooter";

export const metadata: Metadata = {
  title: "QR Code Generator | " + SiteConfig.name,
  description:
    "Create custom QR codes for URLs, text, email, phone, WiFi, and more. Download in PNG or SVG format with customizable colors and styles.",
  keywords: [
    "QR code generator",
    "QR code maker",
    "create QR code",
    "custom QR code",
    "QR code download",
  ],
  openGraph: {
    title: "QR Code Generator | " + SiteConfig.name,
    description:
      "Create custom QR codes for URLs, text, email, phone, WiFi, and more.",
    url: SiteConfig.baseUrl + Routes.generator,
    type: "website",
  },
};

export default function GeneratorPage() {
  return (
    <PageWithHeaderFooter>
      <div className="flex flex-col items-center justify-center min-h-[60vh] gap-6 px-4">
        <h1 className="text-4xl font-bold tracking-tight sm:text-5xl text-center">
          QR Code Generator
        </h1>
        <p className="text-lg text-muted-foreground max-w-2xl text-center">
          Create custom QR codes for URLs, text, email, phone, WiFi, and more.
          Download in high resolution PNG or scalable SVG format.
        </p>
        {/* QR Generator UI will be added in subsequent stories */}
        <div className="mt-8 p-8 border border-dashed border-muted-foreground/30 rounded-lg">
          <p className="text-muted-foreground">
            QR Code Generator coming soon...
          </p>
        </div>
      </div>
    </PageWithHeaderFooter>
  );
}
