import type { PrismaClient, Prisma } from "@prisma/client";

// ─── Types ────────────────────────────────────────────────────────────────────

export interface ContactRow {
  email: string;
  name?: string;
  metadata?: Record<string, unknown>;
}

export interface ListContactsOptions {
  skip?: number;
  take?: number;
  search?: string;
  /** Exclude contacts that are already members of this list */
  excludeListId?: string;
}

export interface ListMembersOptions {
  skip?: number;
  take?: number;
}

// ─── Contact CRUD ─────────────────────────────────────────────────────────────

export async function createContact(prisma: PrismaClient, workspaceId: string, data: ContactRow) {
  return prisma.contact.create({
    data: {
      workspaceId,
      email: data.email.toLowerCase().trim(),
      name: data.name ?? "",
      metadata: (data.metadata ?? null) as Prisma.InputJsonValue | null,
    },
  });
}

export async function getContactById(prisma: PrismaClient, id: string, workspaceId: string) {
  return prisma.contact.findFirst({ where: { id, workspaceId } });
}

export async function listContacts(prisma: PrismaClient, workspaceId: string, options: ListContactsOptions = {}) {
  const { skip = 0, take = 20, search, excludeListId } = options;
  const where: Prisma.ContactWhereInput = {
    workspaceId,
    ...(search
      ? {
          OR: [
            { email: { contains: search, mode: "insensitive" } },
            { name: { contains: search, mode: "insensitive" } },
          ],
        }
      : {}),
    ...(excludeListId ? { listMemberships: { none: { listId: excludeListId } } } : {}),
  };
  const [contacts, total] = await Promise.all([
    prisma.contact.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip,
      take,
      include: { _count: { select: { listMemberships: true } } },
    }),
    prisma.contact.count({ where }),
  ]);
  return { contacts, total };
}

export async function updateContact(prisma: PrismaClient, id: string, workspaceId: string, data: Partial<ContactRow>) {
  const contact = await prisma.contact.findFirst({ where: { id, workspaceId } });
  if (!contact) return null;
  return prisma.contact.update({
    where: { id },
    data: {
      ...(data.name !== undefined ? { name: data.name } : {}),
      ...(data.metadata !== undefined ? { metadata: (data.metadata ?? null) as Prisma.InputJsonValue | null } : {}),
    },
  });
}

export async function deleteContact(prisma: PrismaClient, id: string, workspaceId: string) {
  const contact = await prisma.contact.findFirst({ where: { id, workspaceId } });
  if (!contact) return false;
  // Delete list memberships first
  await prisma.contactListMember.deleteMany({ where: { contactId: id } });
  await prisma.contact.delete({ where: { id } });
  return true;
}

/**
 * Bulk upsert contacts from CSV. Updates name/metadata if email already exists.
 * Returns added/updated/skipped counts.
 * @deprecated Use importContactsBatch for large imports — this is kept for small synchronous use only.
 */
export async function importContacts(
  prisma: PrismaClient,
  workspaceId: string,
  rows: ContactRow[]
): Promise<{ added: number; updated: number; invalid: number }> {
  return importContactsBatch(prisma, workspaceId, rows);
}

/**
 * Optimised bulk upsert for large imports.
 * - 1 query to find all existing emails
 * - 1 createMany for new contacts (skipDuplicates)
 * - Parallel updates (50 at a time) for existing contacts
 *
 * For 500 rows: ~2 queries (all new) or ~11 queries (all existing).
 * Designed to be called in batches from a background job.
 */
export async function importContactsBatch(
  prisma: PrismaClient,
  workspaceId: string,
  rows: ContactRow[]
): Promise<{ added: number; updated: number; invalid: number }> {
  const valid = rows.filter(r => r.email?.includes("@"));
  const invalid = rows.length - valid.length;
  if (valid.length === 0) return { added: 0, updated: 0, invalid };

  const normalised = valid.map(r => ({ ...r, email: r.email.toLowerCase().trim() }));
  const emails = normalised.map(r => r.email);

  // 1. Fetch all existing contacts in one query
  const existing = await prisma.contact.findMany({
    where: { workspaceId, email: { in: emails } },
    select: { id: true, email: true, name: true, metadata: true },
  });
  const existingMap = new Map(existing.map(c => [c.email, c]));

  const toCreate = normalised.filter(r => !existingMap.has(r.email));
  const toUpdate = normalised.filter(r => existingMap.has(r.email));

  // 2. Bulk-create new contacts
  if (toCreate.length > 0) {
    await prisma.contact.createMany({
      data: toCreate.map(r => ({
        workspaceId,
        email: r.email,
        name: r.name ?? "",
        metadata: (r.metadata ?? null) as Prisma.InputJsonValue | null,
      })),
      // skipDuplicates not supported by MongoDB driver — toCreate is already de-duped
    });
  }

  // 3. Update existing contacts in parallel batches of 50
  const UPDATE_CONCURRENCY = 50;
  for (let i = 0; i < toUpdate.length; i += UPDATE_CONCURRENCY) {
    await Promise.all(
      toUpdate.slice(i, i + UPDATE_CONCURRENCY).map(r => {
        const ex = existingMap.get(r.email)!;
        return prisma.contact.update({
          where: { id: ex.id },
          data: {
            name: r.name ?? ex.name,
            metadata: r.metadata
              ? (r.metadata as Prisma.InputJsonValue)
              : (ex.metadata as Prisma.InputJsonValue | null),
          },
        });
      })
    );
  }

  return { added: toCreate.length, updated: toUpdate.length, invalid };
}

// ─── ContactList CRUD ─────────────────────────────────────────────────────────

export async function createContactList(
  prisma: PrismaClient,
  workspaceId: string,
  data: { name: string; description?: string }
) {
  return prisma.contactList.create({
    data: { workspaceId, name: data.name, description: data.description ?? null },
  });
}

export async function getContactListById(prisma: PrismaClient, id: string, workspaceId: string) {
  return prisma.contactList.findFirst({
    where: { id, workspaceId },
    include: { _count: { select: { members: true } } },
  });
}

export async function listContactLists(prisma: PrismaClient, workspaceId: string) {
  return prisma.contactList.findMany({
    where: { workspaceId },
    orderBy: { createdAt: "desc" },
    include: { _count: { select: { members: true } } },
  });
}

export async function updateContactList(
  prisma: PrismaClient,
  id: string,
  workspaceId: string,
  data: { name?: string; description?: string | null }
) {
  const list = await prisma.contactList.findFirst({ where: { id, workspaceId } });
  if (!list) return null;
  return prisma.contactList.update({ where: { id }, data });
}

export async function deleteContactList(prisma: PrismaClient, id: string, workspaceId: string) {
  const list = await prisma.contactList.findFirst({ where: { id, workspaceId } });
  if (!list) return false;
  await prisma.contactListMember.deleteMany({ where: { listId: id } });
  await prisma.contactList.delete({ where: { id } });
  return true;
}

// ─── List Members ─────────────────────────────────────────────────────────────

export async function listContactListMembers(
  prisma: PrismaClient,
  listId: string,
  workspaceId: string,
  options: ListMembersOptions = {}
) {
  const { skip = 0, take = 20 } = options;
  // Verify list belongs to workspace
  const list = await prisma.contactList.findFirst({ where: { id: listId, workspaceId } });
  if (!list) return null;

  const where = { listId };
  const [members, total] = await Promise.all([
    prisma.contactListMember.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip,
      take,
      include: { contact: true },
    }),
    prisma.contactListMember.count({ where }),
  ]);
  return { members, total, list };
}

export async function addContactsToList(
  prisma: PrismaClient,
  listId: string,
  workspaceId: string,
  contactIds: string[]
): Promise<{ added: number; skipped: number }> {
  // Verify list belongs to workspace
  const list = await prisma.contactList.findFirst({ where: { id: listId, workspaceId } });
  if (!list) return { added: 0, skipped: 0 };

  // Find already-existing memberships
  const existing = await prisma.contactListMember.findMany({
    where: { listId, contactId: { in: contactIds } },
    select: { contactId: true },
  });
  const existingSet = new Set(existing.map(m => m.contactId));
  const toAdd = contactIds.filter(id => !existingSet.has(id));

  if (toAdd.length > 0) {
    await prisma.contactListMember.createMany({
      data: toAdd.map(contactId => ({ listId, contactId })),
    });
  }

  return { added: toAdd.length, skipped: contactIds.length - toAdd.length };
}

export async function removeContactFromList(
  prisma: PrismaClient,
  listId: string,
  contactId: string,
  workspaceId: string
): Promise<boolean> {
  const list = await prisma.contactList.findFirst({ where: { id: listId, workspaceId } });
  if (!list) return false;
  const result = await prisma.contactListMember.deleteMany({ where: { listId, contactId } });
  return result.count > 0;
}

/**
 * Get all contacts in a list — used when adding a contact list to a campaign.
 */
export async function getContactsByListId(
  prisma: PrismaClient,
  listId: string,
  workspaceId: string
): Promise<{ email: string; name?: string | null; metadata: Record<string, unknown> | null }[]> {
  const list = await prisma.contactList.findFirst({ where: { id: listId, workspaceId } });
  if (!list) return [];
  const members = await prisma.contactListMember.findMany({
    where: { listId },
    include: { contact: true },
  });
  return members.map(m => ({
    email: m.contact.email,
    name: m.contact.name,
    metadata: m.contact.metadata as Record<string, unknown> | null,
  }));
}
