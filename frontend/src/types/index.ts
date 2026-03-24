export interface User {
  id: string;
  email: string;
  role: 'ADMIN' | 'PROJECT_MANAGER' | 'DEVELOPER';
}

export interface Project {
  id: string;
  client: { name: string };
  created_by: { email: string };
  _count: { tasks: number };
}

export interface Task {
  id: string;
  title: string;
  description?: string;
  status: 'TO_DO' | 'IN_PROGRESS' | 'IN_REVIEW' | 'DONE' | 'OVERDUE';
  priority: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  due_date?: string;
  project: { id: string; client: { name: string } };
  assigned_to?: { email: string };
}

export interface ActivityEvent {
  id: string;
  actor_name: string;
  task_title: string;
  oldStatus: string;
  newStatus: string;
  timestamp: string;
}

export interface Notification {
  id: string;
  type: 'TASK_ASSIGNED' | 'TASK_IN_REVIEW' | 'TASK_OVERDUE';
  read_at?: string;
  created_at: string;
  actor: { email: string };
}