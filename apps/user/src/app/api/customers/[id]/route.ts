import { NextRequest, NextResponse } from "next/server";
import { withPermissionCheck } from "@cms/helpers/auth";
import { WORKSPACE_ROLES } from "@cms/database/user";
import { getCustomerById, updateCustomer, deleteCustomer } from "@cms/database";

interface RouteParams {
  params: Promise<{ id: string }>;
}

async function handleGET(request: NextRequest, { params }: RouteParams): Promise<NextResponse> {
  try {
    const authenticatedUser = (request as any).authenticatedUser as { workspaceId?: string } | undefined;
    if (!authenticatedUser?.workspaceId) {
      return NextResponse.json({ success: false, message: "No workspace selected" }, { status: 400 });
    }

    const { id } = await params;
    const data = await getCustomerById(id, authenticatedUser.workspaceId);
    if (!data) {
      return NextResponse.json({ success: false, message: "Customer not found" }, { status: 404 });
    }

    return NextResponse.json({ success: true, data });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to get customer";
    return NextResponse.json({ success: false, message }, { status: 500 });
  }
}

async function handlePATCH(request: NextRequest, { params }: RouteParams): Promise<NextResponse> {
  try {
    const authenticatedUser = (request as any).authenticatedUser as { workspaceId?: string } | undefined;
    if (!authenticatedUser?.workspaceId) {
      return NextResponse.json({ success: false, message: "No workspace selected" }, { status: 400 });
    }

    const { id } = await params;
    const body = await request.json();
    const data = await updateCustomer(id, authenticatedUser.workspaceId, body);
    return NextResponse.json({ success: true, data });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to update customer";
    return NextResponse.json({ success: false, message }, { status: 500 });
  }
}

async function handleDELETE(request: NextRequest, { params }: RouteParams): Promise<NextResponse> {
  try {
    const authenticatedUser = (request as any).authenticatedUser as { workspaceId?: string } | undefined;
    if (!authenticatedUser?.workspaceId) {
      return NextResponse.json({ success: false, message: "No workspace selected" }, { status: 400 });
    }

    const { id } = await params;
    await deleteCustomer(id, authenticatedUser.workspaceId);
    return NextResponse.json({ success: true, message: "Customer deleted" });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to delete customer";
    return NextResponse.json({ success: false, message }, { status: 500 });
  }
}

export const GET = withPermissionCheck(handleGET, [
  WORKSPACE_ROLES.ADMIN,
  WORKSPACE_ROLES.EDITOR,
  WORKSPACE_ROLES.VIEWER,
]);
export const PATCH = withPermissionCheck(handlePATCH, [WORKSPACE_ROLES.ADMIN, WORKSPACE_ROLES.EDITOR]);
export const DELETE = withPermissionCheck(handleDELETE, [WORKSPACE_ROLES.ADMIN]);
