import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@cms/database";
import { withAuth } from "@cms/helpers/auth";
import { APP_ROLES } from "@cms/database/user";
import { createBlogPost, listBlogPosts } from "@cms/database";

const createBlogPostSchema = z.object({
  title: z.string().min(1).max(200),
  slug: z.string().max(200).optional(),
  description: z.string().min(1),
  excerpt: z.string().max(1000).optional(),
  content: z.string().min(1),
  image: z.string().url().optional().nullable(),
  imageTitle: z.string().optional().nullable(),
  assetFileId: z.string().optional().nullable(),
  folderId: z.string().optional().nullable(),
  published: z.boolean().default(false),
  featured: z.boolean().default(false),
  seoTitle: z.string().optional(),
  seoDescription: z.string().optional(),
  seoKeywords: z.array(z.string()).default([]),
});

async function handleGET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const page = parseInt(searchParams.get("page") || "1", 10);
    const limit = parseInt(searchParams.get("limit") || "20", 10);
    const search = searchParams.get("search") || undefined;
    const published = searchParams.get("published");
    const featured = searchParams.get("featured");
    const folderId = searchParams.get("folderId") || undefined;

    const result = await listBlogPosts(prisma, {
      page,
      limit,
      search,
      published: published !== null ? published === "true" : undefined,
      featured: featured !== null ? featured === "true" : undefined,
      folderId,
    });

    return NextResponse.json({
      docs: result.data,
      totalDocs: result.total,
      totalPages: result.totalPages,
      page: result.page,
      limit: result.limit,
    });
  } catch (error) {
    console.error("[API] Failed to list blog posts:", error);
    return NextResponse.json({ error: "Failed to fetch blog posts" }, { status: 500 });
  }
}

async function handlePOST(request: NextRequest) {
  try {
    const body = await request.json();
    const user = (request as any).authenticatedUser;

    const parsed = createBlogPostSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Validation error", details: parsed.error.issues }, { status: 400 });
    }

    const post = await createBlogPost(
      prisma,
      {
        ...parsed.data,
        seoTitle: parsed.data.seoTitle || parsed.data.title,
        folderId: parsed.data.folderId ?? undefined,
        assetFileId: parsed.data.assetFileId ?? undefined,
      },
      user?.userId
    );
    return NextResponse.json(post, { status: 201 });
  } catch (error) {
    console.error("[API] Failed to create blog post:", error);
    if (error instanceof Error && error.message.includes("already exists")) {
      return NextResponse.json({ error: error.message }, { status: 409 });
    }
    return NextResponse.json({ error: "Failed to create blog post" }, { status: 500 });
  }
}

export const GET = withAuth(handleGET, [APP_ROLES.ADMIN]);
export const POST = withAuth(handlePOST, [APP_ROLES.ADMIN]);
