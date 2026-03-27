import { WorkflowBuilderWrapper } from "@/components/workflows/WorkflowBuilderWrapper";

export default async function WorkflowEditPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <WorkflowBuilderWrapper workflowId={id} />;
}
