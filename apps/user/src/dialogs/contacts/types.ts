import type { DialogOrSheetBaseProps } from "@cms/dialog-manager";

export interface AddContactDialogProps extends DialogOrSheetBaseProps {
  /** If provided, dialog is in edit mode */
  contactId?: string;
  initialData?: {
    email?: string;
    name?: string;
  };
  onSave: (data: { email: string; name: string }) => Promise<void>;
  onSuccess?: () => void;
}

export interface CreateContactListDialogProps extends DialogOrSheetBaseProps {
  /** If provided, dialog is in edit mode */
  listId?: string;
  initialData?: {
    name?: string;
    description?: string;
  };
  onSave: (data: { name: string; description: string }) => Promise<void>;
  onSuccess?: () => void;
}
