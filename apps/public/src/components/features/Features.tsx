"use client";

import { Feature, FeatureProps } from "./Feature";
import { MotionWrapper } from "@cms/ui/components/ui/motion-wrapper";

const featuresList: Omit<FeatureProps, "showCta">[] = [
  {
    category: "Productivity",
    title: "Feature 1",
    description:
      "Lorem ipsum dolor sit amet, consectetur adipiscing elit. Sed euismod, diam sit amet dictum ultrices, nunc magna ullamcorper elit, vitae tincidunt nisl nunc sit amet nunc.",
    imageUrl: "https://placehold.co/600x400",
  },
  {
    category: "Leads generation",
    title: "Feature 2",
    description:
      "Lorem ipsum dolor sit amet, consectetur adipiscing elit. Sed euismod, diam sit amet dictum ultrices, nunc magna ullamcorper elit, vitae tincidunt nisl nunc sit amet nunc.",
    imageUrl: "https://placehold.co/600x400",
  },
];

type FeaturesProps = {
  showCta?: boolean;
};

export const Features = ({ showCta = true }: FeaturesProps) => {
  return (
    <section className="space-y-12 w-full max-w-6xl mx-auto">
      {featuresList.map((feature, index) => (
        <MotionWrapper
          key={index}
          preset={index % 2 === 0 ? "slideLeft" : "slideRight"}
          duration={0.7}
          delay={index * 0.1}
          animateOnMount={false}
          viewportOnce
        >
          <Feature
            category={feature.category}
            title={feature.title}
            description={feature.description}
            imageUrl={feature.imageUrl}
            showCta={showCta}
            reverse={index % 2 === 1}
          />
        </MotionWrapper>
      ))}
    </section>
  );
};
