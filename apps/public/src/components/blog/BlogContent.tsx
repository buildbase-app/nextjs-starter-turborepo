import { Suspense } from "react";
import Link from "next/link";
import { Routes } from "@/data/routes";
import { format } from "date-fns";
import { Calendar, Clock } from "lucide-react";

import { IBlogPost, IBlogTag } from "@/services/blogs";

import { BlogAuthor } from "./BlogAuthor";
import { Badge } from "@cms/ui/components/ui/badge";
import { MotionWrapper } from "@cms/ui/components/ui/motion-wrapper";

import { getBlogTags } from "@/lib/blogs/blog-adapter";
import { cn } from "@cms/ui/lib/utils";

import { TOC_ATTRIBUTES } from "../content/TableOfContents";
import MarkdownView from "../mdx/MarkdownView";
import MDXImage from "../mdx/MDXImage";
import { ShareBlogButton } from "./BlogButtons";

interface BlogContentProps {
  post: IBlogPost;
  className?: string;
  allTags: IBlogTag[];
}

export function BlogContent({ post, className, allTags }: BlogContentProps) {
  const readingTime = Math.ceil(post.content.split(" ").length / 200);
  const blogTags = getBlogTags(post, allTags);

  return (
    <div
      className={cn("w-full space-y-6 md:space-y-10 lg:space-y-16", className)}
    >
      {/* Hero Section */}
      <div className="relative overflow-hidden bg-slate-50 dark:bg-dark-surface-secondary py-10 md:py-14 lg:py-20 rounded-2xl">
        {/* Radial glow */}
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            background: "radial-gradient(ellipse at 50% 0%, rgba(99,102,241,0.14) 0%, rgba(6,182,212,0.07) 50%, transparent 70%)",
          }}
          aria-hidden="true"
        />
        {/* Dot grid */}
        <div
          className="pointer-events-none absolute inset-0 opacity-40"
          style={{
            backgroundImage: "radial-gradient(circle, rgba(99,102,241,0.15) 1px, transparent 1px)",
            backgroundSize: "28px 28px",
            maskImage: "radial-gradient(ellipse at 50% 50%, black 30%, transparent 80%)",
            WebkitMaskImage: "radial-gradient(ellipse at 50% 50%, black 30%, transparent 80%)",
          }}
          aria-hidden="true"
        />
        {/* Bottom fade */}
        <div
          className="pointer-events-none absolute bottom-0 left-0 right-0 h-12"
          style={{ background: "linear-gradient(to bottom, transparent, rgb(248 250 252))" }}
          aria-hidden="true"
        />
        <div
          className="pointer-events-none absolute bottom-0 left-0 right-0 h-12 dark:block hidden"
          style={{ background: "linear-gradient(to bottom, transparent, rgb(17 17 24))" }}
          aria-hidden="true"
        />
        <div className="relative z-10 container mx-auto px-4">
          <div className="max-w-4xl mx-auto text-center space-y-6">
            {/* Eyebrow badge */}
            <MotionWrapper preset="slideUp" delay={0.2}>
              <span className="inline-flex items-center rounded-full border border-indigo-200 dark:border-indigo-900 bg-indigo-50 dark:bg-indigo-500/10 px-3 py-1 text-xs font-semibold uppercase tracking-widest text-indigo-600 dark:text-indigo-400">
                Blog
              </span>
            </MotionWrapper>

            {/* Title */}
            <MotionWrapper
              as="h1"
              preset="slideUp"
              delay={0.3}
              className="text-2xl md:text-3xl lg:text-5xl font-extrabold tracking-tight text-slate-900 dark:text-slate-50 leading-tight scroll-m-40"
              elementProps={{ [TOC_ATTRIBUTES.EXCLUDE]: "true" }}
            >
              {post.title}
            </MotionWrapper>

            {/* Description */}
            {(post.description || post.excerpt) && (
              <MotionWrapper
                as="p"
                preset="slideUp"
                delay={0.4}
                className="text-base md:text-lg lg:text-xl text-slate-400 dark:text-slate-600 max-w-3xl mx-auto"
              >
                {post.description || post.excerpt}
              </MotionWrapper>
            )}

            {/* Meta Information */}
            <MotionWrapper
              preset="slideUp"
              delay={0.5}
              className="flex flex-wrap items-center justify-center gap-4 text-sm text-slate-500 dark:text-slate-400"
            >
              <div className="flex items-center gap-1.5">
                <Calendar className="h-3.5 w-3.5 text-indigo-400" />
                <span>
                  {format(new Date(post.publishedAt || ""), "MMMM d, yyyy")}
                </span>
              </div>
              <span className="text-slate-300 dark:text-slate-700">·</span>
              <div className="flex items-center gap-1.5">
                <Clock className="h-3.5 w-3.5 text-indigo-400" />
                <span>{readingTime} min read</span>
              </div>
            </MotionWrapper>

            {/* Authors */}
            {post.authors && post.authors.length > 0 && (
              <MotionWrapper preset="slideUp" delay={0.6}>
                <BlogAuthor
                  authors={post.authors}
                  variant="full"
                  avatarSize="lg"
                  showLabel={true}
                  align="center"
                />
              </MotionWrapper>
            )}

            {/* Tags */}
            {blogTags && blogTags.length > 0 && (
              <MotionWrapper
                preset="slideUp"
                delay={0.7}
                className="flex flex-wrap justify-center gap-2"
              >
                {blogTags.map((tag) => (
                  <Link
                    key={tag.slug}
                    href={tag.url || `${Routes.blogTags}/${tag.slug}`}
                    className="focus:outline-none"
                  >
                    <Badge
                      variant="secondary"
                      className="bg-indigo-500/10 text-indigo-500 hover:bg-indigo-500/20 transition-colors cursor-pointer"
                    >
                      {tag.title}
                    </Badge>
                  </Link>
                ))}
              </MotionWrapper>
            )}

            {/* Share Button */}
            <MotionWrapper preset="slideUp" delay={0.8}>
              <ShareBlogButton
                title={post.title}
                description={post.description}
                excerpt={post.excerpt || undefined}
              />
            </MotionWrapper>
          </div>
        </div>
      </div>

      {/* Featured Image */}
      {post.image && (
        <MotionWrapper preset="slideUp" delay={0.9}>
          <div className="max-w-4xl mx-auto">
            <MDXImage
              src={post.image}
              alt={post.title}
              className="w-full h-64 md:h-96 object-cover rounded-lg shadow-lg"
              width="100%"
              height="100%"
            />
          </div>
        </MotionWrapper>
      )}

      {/* Content Section */}
      <div>
        <div className="max-w-4xl mx-auto">
          <Suspense
            fallback={
              <div className="flex items-center justify-center min-h-[400px]">
                <div className="text-slate-400 dark:text-slate-600">Loading content...</div>
              </div>
            }
          >
            <MarkdownView content={post.content || ""} />
          </Suspense>
        </div>
      </div>
    </div>
  );
}
