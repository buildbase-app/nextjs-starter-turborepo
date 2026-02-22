export interface CreateCustomerInput {
  externalId: string;
  name?: string;
  email?: string;
  avatar?: string;
  workspaceId: string;
}

export interface UpdateCustomerInput {
  name?: string | null;
  email?: string | null;
  avatar?: string | null;
}

export interface CustomerWithDetails {
  id: string;
  externalId: string;
  name: string | null;
  email: string | null;
  avatar: string | null;
  workspaceId: string;
  createdAt: string;
  updatedAt: string;
}
