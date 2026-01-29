import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@cms/database";
import { getServerUser } from "@cms/helpers/server";

interface RouteParams {
  params: Promise<{ id: string }>;
}

/**
 * PUT /api/comments/:id
 * Update a comment (only author can edit)
 */
export async function PUT(request: NextRequest, { params }: RouteParams) {
  try {
    const user = await getServerUser();
    if (!user?.workspaceId) {
      return NextResponse.json({ success: false, message: "Unauthorized" }, { status: 401 });
    }

    const { id } = await params;
    const body = await request.json();
    const { content } = body;

    if (!content?.trim()) {
      return NextResponse.json({ success: false, message: "Comment content is required" }, { status: 400 });
    }

    // Check if user is the author
    const existingComment = await prisma.comment.findUnique({
      where: { id },
    });

    if (!existingComment) {
      return NextResponse.json({ success: false, message: "Comment not found" }, { status: 404 });
    }

    if (existingComment.authorId !== user.id) {
      return NextResponse.json({ success: false, message: "You can only edit your own comments" }, { status: 403 });
    }

    const comment = await prisma.comment.update({
      where: { id },
      data: { content: content.trim() },
      include: {
        author: {
          select: { id: true, name: true, email: true, image: true },
        },
      },
    });

    return NextResponse.json({
      success: true,
      data: comment,
    });
  } catch (error) {
    console.error("[Comment API] PUT Error:", error);
    return NextResponse.json({ success: false, message: "Failed to update comment" }, { status: 500 });
  }
}

/**
 * DELETE /api/comments/:id
 * Delete a comment (only author can delete)
 */
export async function DELETE(request: NextRequest, { params }: RouteParams) {
  try {
    const user = await getServerUser();
    if (!user?.workspaceId) {
      return NextResponse.json({ success: false, message: "Unauthorized" }, { status: 401 });
    }

    const { id } = await params;

    // Check if user is the author
    const existingComment = await prisma.comment.findUnique({
      where: { id },
    });

    if (!existingComment) {
      return NextResponse.json({ success: false, message: "Comment not found" }, { status: 404 });
    }

    if (existingComment.authorId !== user.id) {
      return NextResponse.json({ success: false, message: "You can only delete your own comments" }, { status: 403 });
    }

    await prisma.comment.delete({
      where: { id },
    });

    return NextResponse.json({
      success: true,
      message: "Comment deleted",
    });
  } catch (error) {
    console.error("[Comment API] DELETE Error:", error);
    return NextResponse.json({ success: false, message: "Failed to delete comment" }, { status: 500 });
  }
}
