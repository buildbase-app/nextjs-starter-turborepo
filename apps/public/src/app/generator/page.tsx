import { Metadata } from "next";
import { Routes } from "@/data/routes";
import { SiteConfig } from "@/config";

import PageWithHeaderFooter from "@/components/layout/PageWithHeaderFooter";
import { QRGeneratorForm } from "./QRGeneratorForm";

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
      <div className="flex flex-col items-center gap-6 px-4 py-8">
        <div className="text-center max-w-2xl">
          <h1 className="text-4xl font-bold tracking-tight sm:text-5xl">
            QR Code Generator
          </h1>
          <p className="mt-4 text-lg text-muted-foreground">
            Create custom QR codes for URLs, text, email, phone, WiFi, and more.
            Download in high resolution PNG or scalable SVG format.
          </p>
        </div>
        <QRGeneratorForm />
      </div>
    </PageWithHeaderFooter>
  );
}
