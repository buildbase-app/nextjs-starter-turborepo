import DUMMY_FAQS from "@/data/faqs";
import { Routes } from "@/data/routes";
import { generateSEOMetadata } from "@/utils/seo";
import { SiteConfig } from "@/config";

import { ClickToActionBox } from "@/components/click-to-action-box/ClickToActionBox";
import { ExplainerVideo } from "@/components/explainer-video/ExplainerVideo";
import { FAQ } from "@/components/faq/FAQ";
import { Features } from "@/components/features/Features";
import { Hero } from "@/components/hero/Hero";
import { Newsletter } from "@/components/newsletter/Newsletter";
import { HomePricingSection } from "@/components/pricing/HomePricingSection";
import PageWithHeaderFooter from "@/components/layout/PageWithHeaderFooter";
import { SalesNotifications } from "@/components/marketing/SalesNotifications";
import Testimonials from "@/components/testimonial/Testimonials";
import { PageWrapper } from "@cms/ui/components/ui/page-wrapper";
import { MotionWrapper } from "@cms/ui/components/ui/motion-wrapper";

export async function generateMetadata() {
  return generateSEOMetadata({
    title: SiteConfig.meta.title,
    description: SiteConfig.meta.description,
    url: `${SiteConfig.baseUrl}${Routes.root}`,
  });
}

export default function Home() {
  return (
    <PageWithHeaderFooter>
      <PageWrapper paddingBlock="none">
        <Hero showCta={true} showBookDemo={true} showUsers={true} />

        <div className="section-divider mx-auto my-16 w-full max-w-4xl" />

        <MotionWrapper preset="slideUp" duration={0.6} delay={0.1} animateOnMount={false} viewportOnce>
          <Features />
        </MotionWrapper>

        <div className="section-divider mx-auto my-16 w-full max-w-4xl" />

        <MotionWrapper preset="fadeIn" duration={0.7} delay={0.1} animateOnMount={false} viewportOnce>
          <ExplainerVideo />
        </MotionWrapper>

        <div className="section-divider mx-auto my-16 w-full max-w-4xl" />

        <MotionWrapper preset="slideUp" duration={0.6} delay={0.1} animateOnMount={false} viewportOnce>
          <FAQ faqs={DUMMY_FAQS} />
        </MotionWrapper>

        <div className="section-divider mx-auto my-16 w-full max-w-4xl" />

        <MotionWrapper preset="slideUp" duration={0.6} delay={0.15} animateOnMount={false} viewportOnce>
          <Testimonials />
        </MotionWrapper>

        <MotionWrapper preset="slideUp" duration={0.6} delay={0.15} animateOnMount={false} viewportOnce>
        <HomePricingSection />
        </MotionWrapper>

        <MotionWrapper preset="scale" duration={0.5} delay={0.1} animateOnMount={false} viewportOnce>
          <Newsletter />
        </MotionWrapper>

        <MotionWrapper preset="slideUp" duration={0.5} delay={0.1} animateOnMount={false} viewportOnce>
          <ClickToActionBox />
        </MotionWrapper>

        <SalesNotifications />
      </PageWrapper>
    </PageWithHeaderFooter>
  );
}
