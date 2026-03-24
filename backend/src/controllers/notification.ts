import { Response } from 'express';
import { AuthRequest } from '../types';
import prisma from '../database';

export class NotificationController {
  static async getNotifications(req: AuthRequest, res: Response) {
    try {
      const user = req.user!;
      const { page = 1, limit = 20 } = req.query;

      const notifications = await prisma.notification.findMany({
        where: { user_id: user.id },
        orderBy: { created_at: 'desc' },
        take: Number(limit),
        skip: (Number(page) - 1) * Number(limit),
        include: {
          actor: { select: { email: true } },
        },
      });

      const unreadCount = await prisma.notification.count({
        where: { user_id: user.id, read_at: null },
      });

      res.set('X-Unread-Count', unreadCount.toString());
      res.json(notifications);
    } catch (error) {
      res.status(500).json({ code: 'ERROR', message: 'Failed to fetch notifications' });
    }
  }

  static async markAsRead(req: AuthRequest, res: Response) {
    try {
      const { id } = req.params;
      const user = req.user!;

      const notification = await prisma.notification.findFirst({
        where: { id, user_id: user.id },
      });
      if (!notification) {
        return res.status(404).json({ code: 'NOT_FOUND', message: 'Notification not found' });
      }

      await prisma.notification.update({
        where: { id },
        data: { read_at: new Date() },
      });

      res.json({ message: 'Notification marked as read' });
    } catch (error) {
      res.status(500).json({ code: 'ERROR', message: 'Failed to mark notification as read' });
    }
  }

  static async markAllAsRead(req: AuthRequest, res: Response) {
    try {
      const user = req.user!;

      await prisma.notification.updateMany({
        where: { user_id: user.id, read_at: null },
        data: { read_at: new Date() },
      });

      res.json({ message: 'All notifications marked as read' });
    } catch (error) {
      res.status(500).json({ code: 'ERROR', message: 'Failed to mark notifications as read' });
    }
  }
}