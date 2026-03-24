import { Request } from 'express';
import { User } from '@prisma/client';

export interface AuthRequest extends Request {
  user?: User;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface CreateProjectRequest {
  client_id: string;
}

export interface CreateTaskRequest {
  project_id: string;
  assigned_to_id: string;
  title: string;
  description?: string;
  priority: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  due_date?: string;
}

export interface UpdateTaskRequest {
  status: 'TO_DO' | 'IN_PROGRESS' | 'IN_REVIEW' | 'DONE';
}

export interface ActivityEvent {
  id: string;
  actor_name: string;
  task_title: string;
  oldStatus: string;
  newStatus: string;
  timestamp: string;
}