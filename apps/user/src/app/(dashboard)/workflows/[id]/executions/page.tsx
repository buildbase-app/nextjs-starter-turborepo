import { WorkflowExecutionDashboard } from "@/components/workflows/WorkflowExecutionDashboard";

export default async function WorkflowExecutionsPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <WorkflowExecutionDashboard workflowId={id} />;
}
