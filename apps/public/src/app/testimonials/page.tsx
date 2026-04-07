import { Routes } from "@/data/routes";
import { generateSEOMetadata } from "@/utils/seo";
import { SiteConfig } from "@/config";

import PageWithHeaderFooter from "@/components/layout/PageWithHeaderFooter";
import TestimonialMarquee, { ITestimonial } from "@/components/testimonials/TestimonialMarquee";

export async function generateMetadata() {
  return generateSEOMetadata({
    title: "Testimonials",
    description: "See what our customers are saying about us on Twitter",
    url: `${SiteConfig.baseUrl}${Routes.testimonials}`,
  });
}

const testimonials: ITestimonial[] = [
  {
    id: 1,
    author: {
      name: "Alex Thompson",
      username: "@alexthompson",
      avatar: "/placeholder.svg?height=48&width=48",
      verified: true,
      role: "Head of Engineering",
    },
    content:
      "EmailBuilder Studio replaced our entire email toolchain. The drag-and-drop editor is intuitive enough for our marketing team, and the react-email JSX export keeps our devs happy. Huge win for us.",
    date: "15 Mar 2026",
    metrics: {
      likes: 24,
      replies: 6,
    },
  },
  {
    id: 2,
    author: {
      name: "Priya Sharma",
      username: "@priyasharma",
      avatar: "/placeholder.svg?height=48&width=48",
      verified: true,
      role: "Director of Engineering",
    },
    content:
      "The multi-provider support is a game changer. We route transactional through SES and marketing through SendGrid. Open/click tracking, campaign automation, workflow builder — all in one self-hosted platform. No more per-email fees.",
    date: "22 Feb 2026",
    metrics: {
      likes: 31,
      replies: 8,
    },
  },
  {
    id: 3,
    author: {
      name: "Michael Chen",
      username: "@michaelchen",
      avatar: "/placeholder.svg?height=48&width=48",
      verified: false,
    },
    content:
      "We evaluated Mailchimp, Loops, and Resend. EmailBuilder Studio won because it's self-hosted, open source, and gives us full control over our email infrastructure. The visual editor is genuinely great — our designers use it daily.",
    date: "8 Jan 2026",
    metrics: {
      likes: 18,
      replies: 4,
    },
  },
];

const TestimonialWall = () => {
  return (
    <PageWithHeaderFooter>
      <section
        className="w-full py-20 md:py-32 px-5 md:px-20 bg-white dark:bg-dark-surface"
      >
        <div className="mx-auto max-w-4xl space-y-10">
          {/* Header */}
          <div className="text-center">
            <span className="mk-eyebrow mb-3 block">Testimonials</span>
            <h1
              className="font-extrabold leading-tight text-3xl md:text-4xl text-slate-900 dark:text-slate-50"
            >
              Loved by developers <span className="mk-gradient-text">worldwide.</span>
            </h1>
            <p
              className="mx-auto mt-4 max-w-xl leading-relaxed text-lg text-slate-600 dark:text-slate-400"
            >
              See what our customers are saying about us on Twitter
            </p>
          </div>

          <TestimonialMarquee testimonials={testimonials} />
        </div>
      </section>
    </PageWithHeaderFooter>
  );
};

export default TestimonialWall;
