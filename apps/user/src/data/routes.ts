/**
 * Route constants for User App
 *
 * Centralized route definitions to avoid hardcoding strings throughout the app.
 * Import and use these constants instead of hardcoding route paths.
 */

export const Routes = {
  /**
   * Public routes
   */
  login: "/login",

  /**
   * Protected routes - Dashboard and user features
   */
  dashboard: "/",
  profile: "/profile",
  notifications: "/notifications",

  /**
   * Project management routes
   */
  projects: "/projects",
  project: (id: string) => `/projects/${id}`,
  projectBoard: (id: string) => `/projects/${id}/board`,
  projectSettings: (id: string) => `/projects/${id}/settings`,

  /**
   * API routes
   */
  api: {
    auth: {
      verify: "/api/auth/verify",
      logout: "/api/auth/logout",
      workspaceEvent: "/api/auth/workspace-event",
    },
    dashboard: "/api/dashboard",
    projects: "/api/projects",
    project: (id: string) => `/api/projects/${id}`,
    projectStats: (id: string) => `/api/projects/${id}/stats`,
    projectLabels: (id: string) => `/api/projects/${id}/labels`,
    projectMembers: (id: string) => `/api/projects/${id}/members`,
    boards: (id: string) => `/api/boards/${id}`,
    boardColumns: (id: string) => `/api/boards/${id}/columns`,
    columns: (id: string) => `/api/columns/${id}`,
    tasks: "/api/tasks",
    task: (id: string) => `/api/tasks/${id}`,
    taskComments: (taskId: string) => `/api/tasks/${taskId}/comments`,
    taskSubtasks: (taskId: string) => `/api/tasks/${taskId}/subtasks`,
    comments: (id: string) => `/api/comments/${id}`,
    labels: (id: string) => `/api/labels/${id}`,
    projectSprints: (projectId: string) => `/api/projects/${projectId}/sprints`,
    sprints: (id: string) => `/api/sprints/${id}`,
    subtasks: (id: string) => `/api/subtasks/${id}`,
    taskTimeEntries: (taskId: string) => `/api/tasks/${taskId}/time`,
    timeEntry: (id: string) => `/api/time/${id}`,
    notifications: "/api/notifications",
    notification: (id: string) => `/api/notifications/${id}`,
    notificationsReadAll: "/api/notifications/read-all",
  },
} as const;

/**
 * Type for route values
 */
export type Route = (typeof Routes)[keyof typeof Routes] | string;
