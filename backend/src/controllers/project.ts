import { Response } from 'express';
import { z } from 'zod';
import { AuthRequest } from '../types';
import prisma from '../database';

const createProjectSchema = z.object({
  client_id: z.string(),
});

export class ProjectController {
  static async getProjects(req: AuthRequest, res: Response) {
    try {
      const user = req.user!;
      let projects;

      if (user.role === 'ADMIN') {
        projects = await prisma.project.findMany({
          include: {
            client: true,
            created_by: { select: { email: true } },
            _count: { select: { tasks: true } },
          },
        });
      } else if (user.role === 'PROJECT_MANAGER') {
        projects = await prisma.project.findMany({
          where: { created_by_id: user.id },
          include: {
            client: true,
            created_by: { select: { email: true } },
            _count: { select: { tasks: true } },
          },
        });
      } else {
        // Developer: projects with assigned tasks
        const taskProjects = await prisma.task.findMany({
          where: { assigned_to_id: user.id },
          select: { project_id: true },
          distinct: ['project_id'],
        });
        const projectIds: string[] = taskProjects.map((tp: { project_id: string }) => tp.project_id);
        projects = await prisma.project.findMany({
          where: { id: { in: projectIds } },
          include: {
            client: true,
            created_by: { select: { email: true } },
            _count: { select: { tasks: true } },
          },
        });
      }

      res.json(projects);
    } catch (error) {
      res.status(500).json({ code: 'ERROR', message: 'Failed to fetch projects' });
    }
  }

  static async createProject(req: AuthRequest, res: Response) {
    try {
      const { client_id } = createProjectSchema.parse(req.body);
      const user = req.user!;

      const project = await prisma.project.create({
        data: {
          client_id,
          created_by_id: user.id,
        },
        include: {
          client: true,
          created_by: { select: { email: true } },
        },
      });

      res.status(201).json(project);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ code: 'INVALID_INPUT', fields: error.flatten().fieldErrors });
      }
      res.status(500).json({ code: 'ERROR', message: 'Failed to create project' });
    }
  }

  static async deleteProject(req: AuthRequest, res: Response) {
    try {
      const { id } = req.params;
      const user = req.user!;

      const project = await prisma.project.findUnique({ where: { id } });
      if (!project) {
        return res.status(404).json({ code: 'NOT_FOUND', message: 'Project not found' });
      }

      if (user.role !== 'ADMIN') {
        return res.status(403).json({ code: 'FORBIDDEN', message: 'Only admin can delete projects' });
      }

      await prisma.project.delete({ where: { id } });
      res.json({ message: 'Project deleted' });
    } catch (error) {
      res.status(500).json({ code: 'ERROR', message: 'Failed to delete project' });
    }
  }
}