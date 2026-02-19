/**
 * @cms/database - Folder Permissions
 */

import { prisma } from "../index";

export async function checkFolderPermission(
  folderId: string,
  userId: string,
  requiredRole: "owner" | "editor" | "viewer"
): Promise<boolean> {
  const folderUser = await prisma.folderUser.findUnique({
    where: { folderId_userId: { folderId, userId } },
  });

  if (!folderUser) return false;

  const roleHierarchy: Record<string, number> = {
    owner: 3,
    editor: 2,
    viewer: 1,
  };

  return (roleHierarchy[folderUser.role] ?? 0) >= (roleHierarchy[requiredRole] ?? 0);
}

export async function addFolderUser(
  folderId: string,
  userId: string,
  role: "owner" | "editor" | "viewer",
  workspaceId: string
): Promise<unknown> {
  // Verify folder belongs to workspace
  const folder = await prisma.linkFolder.findFirst({
    where: { id: folderId, workspaceId },
  });
  if (!folder) throw new Error("Folder not found");

  return prisma.folderUser.upsert({
    where: { folderId_userId: { folderId, userId } },
    create: { folderId, userId, role },
    update: { role },
  });
}

export async function removeFolderUser(folderId: string, userId: string, workspaceId: string): Promise<void> {
  const folder = await prisma.linkFolder.findFirst({
    where: { id: folderId, workspaceId },
  });
  if (!folder) throw new Error("Folder not found");

  const folderUser = await prisma.folderUser.findUnique({
    where: { folderId_userId: { folderId, userId } },
  });
  if (!folderUser) throw new Error("User not found in folder");

  await prisma.folderUser.delete({
    where: { id: folderUser.id },
  });
}

export async function listFolderUsers(
  folderId: string,
  workspaceId: string
): Promise<Array<{ id: string; userId: string; role: string; createdAt: string }>> {
  const folder = await prisma.linkFolder.findFirst({
    where: { id: folderId, workspaceId },
  });
  if (!folder) throw new Error("Folder not found");

  const users = await prisma.folderUser.findMany({
    where: { folderId },
    orderBy: { createdAt: "asc" },
  });

  return users.map(u => ({
    id: u.id,
    userId: u.userId,
    role: u.role,
    createdAt: u.createdAt instanceof Date ? u.createdAt.toISOString() : u.createdAt,
  }));
}
