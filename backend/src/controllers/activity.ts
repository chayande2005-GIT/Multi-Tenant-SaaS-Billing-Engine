import { Response } from 'express';
import { AuthRequest } from '../types';
import { ActivityLogService } from '../services/activityLog';

export class ActivityController {
  static async getActivity(req: AuthRequest, res: Response) {
    try {
      const user = req.user!;
      const activities = await ActivityLogService.getActivityForUser(user);

      const formattedActivities = activities.map(activity => ({
        id: activity.id,
        actor_name: activity.user.email,
        task_title: activity.task.title,
        oldStatus: activity.before_state || '',
        newStatus: activity.after_state || '',
        timestamp: activity.created_at.toISOString(),
      }));

      res.json(formattedActivities);
    } catch (error) {
      res.status(500).json({ code: 'ERROR', message: 'Failed to fetch activity' });
    }
  }
}