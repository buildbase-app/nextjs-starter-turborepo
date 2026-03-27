import type { PrismaClient, WorkflowAssignmentStatus, WorkflowExecutionStatus } from "@prisma/client";

// ─── Types ────────────────────────────────────────────────────────────────────

export interface FlowNode {
  id: string;
  type: string;
  data: Record<string, unknown>;
  position: { x: number; y: number };
}

export interface FlowEdge {
  id: string;
  source: string;
  target: string;
}

export interface WorkflowFlow {
  nodes: FlowNode[];
  edges: FlowEdge[];
}

export interface CreateWorkflowInput {
  workspaceId: string;
  name: string;
  description?: string;
  flow: WorkflowFlow;
  createdById?: string;
}

export interface UpdateWorkflowInput {
  name?: string;
  description?: string;
  flow?: WorkflowFlow;
  isActive?: boolean;
}

export interface WorkflowStep {
  /** Cumulative delay from assignment start (used for relative calculation between steps) */
  delayDays: number;
  templateId: string;
  stepName: string;
  stepIndex: number;
}

export interface AssignWorkflowInput {
  workspaceId: string;
  workflowId: string;
  userEmail: string;
  userName?: string;
}

export interface ListWorkflowsOptions {
  skip?: number;
  take?: number;
}

export interface ListExecutionsOptions {
  skip?: number;
  take?: number;
  status?: WorkflowExecutionStatus;
}

// ─── Flow Parser ──────────────────────────────────────────────────────────────

/**
 * Parses a React Flow JSON into an ordered list of email steps.
 * delayDays is cumulative from the workflow start — used to derive
 * relative delays between consecutive steps.
 */
export function parseFlowToSteps(flow: WorkflowFlow): WorkflowStep[] {
  const steps: WorkflowStep[] = [];
  const edgeMap = new Map<string, string>(); // source -> target

  for (const edge of flow.edges) {
    edgeMap.set(edge.source, edge.target);
  }

  const startNode = flow.nodes.find(n => n.type === "start");
  if (!startNode) throw new Error("No start node found in workflow");

  let currentNodeId: string | undefined = edgeMap.get(startNode.id);
  let cumulativeDays = 0;
  let stepIndex = 0;
  const visited = new Set<string>();

  while (currentNodeId) {
    if (visited.has(currentNodeId)) break; // loop guard
    visited.add(currentNodeId);

    const node = flow.nodes.find(n => n.id === currentNodeId);
    if (!node) break;

    if (node.type === "delay") {
      const days = typeof node.data.days === "number" ? node.data.days : Number(node.data.days) || 0;
      cumulativeDays += days;
    } else if (node.type === "email") {
      const templateId = node.data.templateId as string;
      const templateName = (node.data.templateName as string) || `Email ${stepIndex + 1}`;
      if (templateId) {
        steps.push({ delayDays: cumulativeDays, templateId, stepName: templateName, stepIndex: stepIndex++ });
      }
    }

    currentNodeId = edgeMap.get(currentNodeId);
  }

  return steps;
}

// ─── Workflow CRUD ────────────────────────────────────────────────────────────

export async function createWorkflow(prisma: PrismaClient, input: CreateWorkflowInput) {
  return prisma.workflow.create({
    data: {
      workspaceId: input.workspaceId,
      name: input.name,
      description: input.description,
      flow: input.flow as never,
      createdById: input.createdById,
    },
  });
}

export async function getWorkflowById(prisma: PrismaClient, id: string, workspaceId: string) {
  return prisma.workflow.findFirst({ where: { id, workspaceId } });
}

export async function listWorkflows(prisma: PrismaClient, workspaceId: string, options: ListWorkflowsOptions = {}) {
  const { skip = 0, take = 20 } = options;
  const [workflows, total] = await Promise.all([
    prisma.workflow.findMany({
      where: { workspaceId },
      orderBy: { createdAt: "desc" },
      skip,
      take,
    }),
    prisma.workflow.count({ where: { workspaceId } }),
  ]);
  return { workflows, total };
}

export async function updateWorkflow(prisma: PrismaClient, id: string, workspaceId: string, data: UpdateWorkflowInput) {
  const existing = await prisma.workflow.findFirst({ where: { id, workspaceId } });
  if (!existing) return null;
  return prisma.workflow.update({
    where: { id },
    data: {
      ...(data.name !== undefined ? { name: data.name } : {}),
      ...(data.description !== undefined ? { description: data.description } : {}),
      ...(data.flow !== undefined ? { flow: data.flow as never } : {}),
      ...(data.isActive !== undefined ? { isActive: data.isActive } : {}),
    },
  });
}

export async function deleteWorkflow(prisma: PrismaClient, id: string, workspaceId: string) {
  const existing = await prisma.workflow.findFirst({ where: { id, workspaceId } });
  if (!existing) return null;
  return prisma.workflow.delete({ where: { id } });
}

// ─── Assignments ─────────────────────────────────────────────────────────────

/**
 * Assigns a workflow to a recipient.
 * ONLY creates the first execution record (step 0).
 * Subsequent steps are enqueued by the cron job after each step completes.
 * This makes pause/resume/cancel cheap — just flip the assignment status.
 */
export async function assignWorkflow(prisma: PrismaClient, input: AssignWorkflowInput) {
  const workflow = await prisma.workflow.findFirst({ where: { id: input.workflowId, workspaceId: input.workspaceId } });
  if (!workflow) throw new Error("Workflow not found");

  const flow = workflow.flow as unknown as WorkflowFlow;
  const steps = parseFlowToSteps(flow);

  if (steps.length === 0) throw new Error("Workflow has no email steps — add at least one Email node");

  // eslint-disable-next-line @typescript-eslint/no-non-null-assertion
  const firstStep = steps[0]!;
  const scheduledAt = new Date(Date.now() + firstStep.delayDays * 24 * 60 * 60 * 1000);

  return prisma.$transaction(async tx => {
    const assignment = await tx.workflowAssignment.create({
      data: {
        workspaceId: input.workspaceId,
        workflowId: input.workflowId,
        userEmail: input.userEmail,
        userName: input.userName,
      },
    });

    // Only queue the FIRST step — QStash enqueues the next after each send
    await tx.workflowExecution.create({
      data: {
        workspaceId: input.workspaceId,
        assignmentId: assignment.id,
        stepIndex: firstStep.stepIndex,
        stepName: firstStep.stepName,
        templateId: firstStep.templateId,
        scheduledAt,
      },
    });

    return {
      assignment,
      firstStepIndex: firstStep.stepIndex,
      firstStepDelaySeconds: firstStep.delayDays * 24 * 60 * 60,
    };
  });
}

/**
 * After a step is sent, enqueue the next step.
 * relativeDays = nextStep.delayDays - currentStep.delayDays (the gap between steps).
 */
export type EnqueueNextStepResult =
  | { enqueued: false }
  | { enqueued: true; nextStepIndex: number; delaySeconds: number };

export async function enqueueNextStep(
  prisma: PrismaClient,
  assignmentId: string,
  workspaceId: string,
  completedStepIndex: number,
  sentAt: Date,
  flow: WorkflowFlow
): Promise<EnqueueNextStepResult> {
  const steps = parseFlowToSteps(flow);
  const currentStep = steps[completedStepIndex];
  const nextStep = steps[completedStepIndex + 1];

  if (!nextStep) return { enqueued: false };

  const relativeDays = nextStep.delayDays - (currentStep?.delayDays ?? 0);
  const delaySeconds = relativeDays * 24 * 60 * 60;
  const scheduledAt = new Date(sentAt.getTime() + delaySeconds * 1000);

  await prisma.workflowExecution.create({
    data: {
      workspaceId,
      assignmentId,
      stepIndex: nextStep.stepIndex,
      stepName: nextStep.stepName,
      templateId: nextStep.templateId,
      scheduledAt,
    },
  });

  return { enqueued: true, nextStepIndex: nextStep.stepIndex, delaySeconds };
}

/**
 * Pause, resume, or cancel an assignment.
 * - PAUSED: cron skips processing; the pending execution stays untouched.
 * - ACTIVE:  cron resumes from the existing pending execution.
 * - CANCELLED: cron skips and marks the pending execution as SKIPPED.
 */
export async function updateAssignmentStatus(
  prisma: PrismaClient,
  assignmentId: string,
  workspaceId: string,
  status: WorkflowAssignmentStatus
) {
  const assignment = await prisma.workflowAssignment.findFirst({
    where: { id: assignmentId, workspaceId },
  });
  if (!assignment) return null;
  if (assignment.status === "COMPLETED") throw new Error("Cannot change status of a completed assignment");

  return prisma.workflowAssignment.update({
    where: { id: assignmentId },
    data: {
      status,
      ...(status === "COMPLETED" ? { completedAt: new Date() } : {}),
    },
  });
}

export async function listAssignments(prisma: PrismaClient, workflowId: string, workspaceId: string) {
  return prisma.workflowAssignment.findMany({
    where: { workflowId, workspaceId },
    orderBy: { startedAt: "desc" },
    include: { executions: { orderBy: { stepIndex: "asc" } } },
  });
}

export async function getAssignmentById(prisma: PrismaClient, assignmentId: string, workspaceId: string) {
  return prisma.workflowAssignment.findFirst({
    where: { id: assignmentId, workspaceId },
    include: { executions: { orderBy: { stepIndex: "asc" } } },
  });
}

// ─── Executions ───────────────────────────────────────────────────────────────

export async function listExecutions(prisma: PrismaClient, workspaceId: string, options: ListExecutionsOptions = {}) {
  const { skip = 0, take = 20, status } = options;
  const where = { workspaceId, ...(status ? { status } : {}) };
  const [executions, total] = await Promise.all([
    prisma.workflowExecution.findMany({
      where,
      orderBy: { scheduledAt: "desc" },
      skip,
      take,
      include: {
        assignment: {
          select: {
            userEmail: true,
            userName: true,
            status: true,
            workflow: { select: { name: true } },
          },
        },
      },
    }),
    prisma.workflowExecution.count({ where }),
  ]);
  return { executions, total };
}

/**
 * Fetch due executions for the cron job.
 * Includes workflow flow so the cron can enqueue the next step.
 */
export async function getDueWorkflowExecutions(prisma: PrismaClient, limit = 100) {
  return prisma.workflowExecution.findMany({
    where: {
      status: "PENDING",
      scheduledAt: { lte: new Date() },
    },
    take: limit,
    orderBy: { scheduledAt: "asc" },
    include: {
      assignment: {
        select: {
          userEmail: true,
          userName: true,
          status: true,
          workspaceId: true,
          workflowId: true,
          workflow: {
            select: {
              name: true,
              flow: true, // needed to enqueue next step
            },
          },
        },
      },
    },
  });
}

export async function updateWorkflowExecution(
  prisma: PrismaClient,
  id: string,
  data: { status: WorkflowExecutionStatus; sentAt?: Date; errorMessage?: string }
) {
  return prisma.workflowExecution.update({ where: { id }, data });
}

/** Mark assignment COMPLETED when no more pending executions exist. */
export async function checkAndCompleteAssignment(prisma: PrismaClient, assignmentId: string) {
  const pending = await prisma.workflowExecution.count({
    where: { assignmentId, status: "PENDING" },
  });
  if (pending === 0) {
    await prisma.workflowAssignment.update({
      where: { id: assignmentId },
      data: { status: "COMPLETED" as WorkflowAssignmentStatus, completedAt: new Date() },
    });
  }
}
