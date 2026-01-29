export interface Task {
  id: string;
  key: string;
  title: string;
  description?: string | null;
  status: string;
  priority: string;
  type: string;
  order: number;
  columnId: string;
  sprintId?: string | null;
  parentId?: string | null;
  dueDate?: string | null;
  labelIds?: string[];
  assignee?: { id: string; name: string | null; email: string; image: string | null } | null;
  reporter?: { id: string; name: string | null; email: string; image: string | null } | null;
  parent?: { id: string; key: string; title: string } | null;
  subtasks?: { id: string; key: string; title: string; status: string }[];
  estimatedTime?: number | null;
  loggedTime?: number | null;
  _count?: { comments: number; subtasks: number };
  _subtaskProgress?: { completed: number; total: number };
}

export interface Column {
  id: string;
  name: string;
  order: number;
  color: string | null;
  tasks: Task[];
}

export interface Board {
  id: string;
  name: string;
  type: string;
  isDefault?: boolean;
  project?: { id: string; name: string; key: string };
  columns: Column[];
}

export interface Member {
  id: string;
  name: string | null;
  email: string;
  image: string | null;
}

export interface Label {
  id: string;
  name: string;
  color: string;
}
