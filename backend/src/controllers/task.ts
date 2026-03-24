import { Response } from 'express';
import { z } from 'zod';
import { AuthRequest } from '../types';
import prisma from '../database';
import { ActivityLogService } from '../services/activityLog';
import { io } from '../index';

const createTaskSchema = z.object({
  project_id: z.string(),
  assigned_to_id: z.string(),
  title: z.string().min(1),
  description: z.string().optional(),
  priority: z.enum(['LOW', 'MEDIUM', 'HIGH', 'CRITICAL']),
  due_date: z.string().optional(),
});

const updateTaskSchema = z.object({
  status: z.enum(['TO_DO', 'IN_PROGRESS', 'IN_REVIEW', 'DONE']),
});

export class TaskController {
  static async getTasks(req: AuthRequest, res: Response) {
    try {
      const user = req.user!;
      const { status, priority, due_date } = req.query;

      let where: any = {};

      if (status) where.status = status;
      if (priority) where.priority = priority;
      if (due_date) where.due_date = { lte: new Date(due_date as string) };

      if (user.role === 'ADMIN') {
        // No additional filter
      } else if (user.role === 'PROJECT_MANAGER') {
        where.project = { created_by_id: user.id };
      } else {
        where.assigned_to_id = user.id;
      }

      const tasks = await prisma.task.findMany({
        where,
        include: {
          project: { select: { id: true, client: { select: { name: true } } } },
          assigned_to: { select: { email: true } },
        },
        orderBy: [
          { priority: 'desc' },
          { due_date: 'asc' },
        ],
      });

      res.json(tasks);
    } catch (error) {
      res.status(500).json({ code: 'ERROR', message: 'Failed to fetch tasks' });
    }
  }

  static async createTask(req: AuthRequest, res: Response) {
    try {
      const data = createTaskSchema.parse(req.body);
      const user = req.user!;

      // Check if assigned_to is a developer
      const assignedUser = await prisma.user.findUnique({ where: { id: data.assigned_to_id } });
      if (!assignedUser || assignedUser.role !== 'DEVELOPER') {
        return res.status(400).json({ code: 'INVALID_ASSIGNEE', message: 'Assigned user must be a developer' });
      }

      // Check project access
      const project = await prisma.project.findUnique({ where: { id: data.project_id } });
      if (!project) {
        return res.status(404).json({ code: 'NOT_FOUND', message: 'Project not found' });
      }

      if (user.role === 'PROJECT_MANAGER' && project.created_by_id !== user.id) {
        return res.status(403).json({ code: 'FORBIDDEN', message: 'Cannot create tasks in other PM\'s projects' });
      }

      const task = await prisma.task.create({
        data: {
          ...data,
          due_date: data.due_date ? new Date(data.due_date) : null,
        },
        include: {
          project: { select: { id: true, client: { select: { name: true } } } },
          assigned_to: { select: { email: true } },
        },
      });

      // Create notification for assigned developer
      await prisma.notification.create({
        data: {
          user_id: data.assigned_to_id,
          actor_id: user.id,
          type: 'TASK_ASSIGNED',
        },
      });

      // Emit notification
      io.to(`user:${data.assigned_to_id}`).emit('notification', {
        type: 'TASK_ASSIGNED',
        message: `You have been assigned to task: ${task.title}`,
      });

      res.status(201).json(task);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ code: 'INVALID_INPUT', fields: error.flatten().fieldErrors });
      }
      res.status(500).json({ code: 'ERROR', message: 'Failed to create task' });
    }
  }

  static async updateTask(req: AuthRequest, res: Response) {
    try {
      const { id } = req.params;
      const { status } = updateTaskSchema.parse(req.body);
      const user = req.user!;

      const task = await prisma.task.findUnique({
        where: { id },
        include: { project: true, assigned_to: true },
      });
      if (!task) {
        return res.status(404).json({ code: 'NOT_FOUND', message: 'Task not found' });
      }

      // Check permissions
      if (user.role === 'DEVELOPER' && task.assigned_to_id !== user.id) {
        return res.status(403).json({ code: 'FORBIDDEN', message: 'Cannot update other developers\' tasks' });
      }
      if (user.role === 'PROJECT_MANAGER' && task.project.created_by_id !== user.id) {
        return res.status(403).json({ code: 'FORBIDDEN', message: 'Cannot update tasks in other PM\'s projects' });
      }

      const oldStatus = task.status;
      const updatedTask = await prisma.task.update({
        where: { id },
        data: { status },
        include: {
          project: { select: { id: true, client: { select: { name: true } } } },
          assigned_to: { select: { email: true } },
        },
      });

      // Log activity
      await ActivityLogService.logTaskStatusChange(user.id, id, oldStatus, status);

      // Emit activity event
      const event = {
        id: Date.now().toString(),
        actor_name: user.email,
        task_title: updatedTask.title,
        oldStatus,
        newStatus: status,
        timestamp: new Date().toISOString(),
      };

      io.to(`project:${task.project_id}`).emit('activity', event);

      // If status changed to IN_REVIEW, notify PM
      if (status === 'IN_REVIEW' && task.project.created_by_id) {
        await prisma.notification.create({
          data: {
            user_id: task.project.created_by_id,
            actor_id: user.id,
            type: 'TASK_IN_REVIEW',
          },
        });

        io.to(`user:${task.project.created_by_id}`).emit('notification', {
          type: 'TASK_IN_REVIEW',
          message: `Task "${updatedTask.title}" is ready for review`,
        });
      }

      res.json(updatedTask);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ code: 'INVALID_INPUT', fields: error.flatten().fieldErrors });
      }
      res.status(500).json({ code: 'ERROR', message: 'Failed to update task' });
    }
  }
}