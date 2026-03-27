import { ContactListDetail } from "@/components/contacts/ContactListDetail";

export default async function ContactListDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <ContactListDetail listId={id} />;
}
