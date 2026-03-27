import { WorkflowAssignWrapper } from "@/components/workflows/WorkflowAssignWrapper";

export default async function WorkflowAssignPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <WorkflowAssignWrapper workflowId={id} />;
}
