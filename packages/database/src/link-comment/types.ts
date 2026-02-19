/**
 * @cms/database - Link Comment Types
 */

export interface CreateLinkCommentInput {
  content: string;
  linkId: string;
  userId: string;
  workspaceId: string;
}

export interface LinkCommentWithUser {
  id: string;
  content: string;
  linkId: string;
  user: { id: string; name: string | null; image: string | null };
  createdAt: string;
  updatedAt: string;
}
