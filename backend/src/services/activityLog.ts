import prisma from '../database';

type UserRole = 'ADMIN' | 'PROJECT_MANAGER' | 'DEVELOPER';

interface UserReference {
  id: string;
  role: UserRole;
}

export class ActivityLogService {
  static async logTaskStatusChange(userId: string, taskId: string, beforeState: string, afterState: string) {
    await prisma.activityLog.create({
      data: {
        user_id: userId,
        task_id: taskId,
        action: 'status_change',
        before_state: beforeState,
        after_state: afterState,
      },
    });
  }

  static async getActivityForUser(user: UserReference, limit = 20) {
    if (user.role === 'ADMIN') {
      return await prisma.activityLog.findMany({
        take: limit,
        orderBy: { created_at: 'desc' },
        include: {
          user: { select: { email: true } },
          task: { select: { title: true, project: { select: { id: true } } } },
        },
      });
    } else if (user.role === 'PROJECT_MANAGER') {
      return await prisma.activityLog.findMany({
        where: {
          task: {
            project: {
              created_by_id: user.id,
            },
          },
        },
        take: limit,
        orderBy: { created_at: 'desc' },
        include: {
          user: { select: { email: true } },
          task: { select: { title: true, project: { select: { id: true } } } },
        },
      });
    } else {
      return await prisma.activityLog.findMany({
        where: {
          task: {
            assigned_to_id: user.id,
          },
        },
        take: limit,
        orderBy: { created_at: 'desc' },
        include: {
          user: { select: { email: true } },
          task: { select: { title: true, project: { select: { id: true } } } },
        },
      });
    }
  }
}