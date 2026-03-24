import React, { useEffect, useState } from 'react';
import { useAuth } from '../store/AuthContext';
import { Project, Task, ActivityEvent, Notification } from '../types';
import { projectAPI, taskAPI, activityAPI, notificationAPI } from '../services/api';
import { socketService } from '../services/socket';

const Dashboard: React.FC = () => {
  const { user, logout } = useAuth();
  const [projects, setProjects] = useState<Project[]>([]);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [activities, setActivities] = useState<ActivityEvent[]>([]);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);

  useEffect(() => {
    if (user) {
      loadData();
      socketService.connect();

      // Join rooms based on role
      const rooms: string[] = [];
      if (user.role === 'ADMIN') {
        rooms.push('admin:feed');
      } else if (user.role === 'PROJECT_MANAGER') {
        rooms.push(`pm:${user.id}:feed`);
      } else {
        rooms.push(`developer:${user.id}:feed`);
      }
      socketService.joinRooms(rooms);

      socketService.onActivity((event) => {
        setActivities(prev => [event, ...prev.slice(0, 19)]);
      });

      socketService.onNotification((notification) => {
        setNotifications(prev => [notification, ...prev]);
        setUnreadCount(prev => prev + 1);
      });

      return () => {
        socketService.disconnect();
      };
    }
  }, [user]);

  const loadData = async () => {
    try {
      const [projectsRes, tasksRes, activitiesRes, notificationsRes] = await Promise.all([
        projectAPI.getProjects(),
        taskAPI.getTasks(),
        activityAPI.getActivity(),
        notificationAPI.getNotifications(),
      ]);

      setProjects(projectsRes.data);
      setTasks(tasksRes.data);
      setActivities(activitiesRes.data);
      setNotifications(notificationsRes.data);
      setUnreadCount(parseInt(notificationsRes.headers['x-unread-count'] || '0'));
    } catch (error) {
      console.error('Failed to load data', error);
    }
  };

  const handleTaskUpdate = async (taskId: string, status: string) => {
    try {
      await taskAPI.updateTask(taskId, { status });
      // Update local state
      setTasks(prev => prev.map(task => 
        task.id === taskId ? { ...task, status: status as any } : task
      ));
    } catch (error) {
      console.error('Failed to update task', error);
    }
  };

  const markNotificationAsRead = async (id: string) => {
    try {
      await notificationAPI.markAsRead(id);
      setNotifications(prev => prev.map(n => 
        n.id === id ? { ...n, read_at: new Date().toISOString() } : n
      ));
      setUnreadCount(prev => Math.max(0, prev - 1));
    } catch (error) {
      console.error('Failed to mark notification as read', error);
    }
  };

  const markAllNotificationsAsRead = async () => {
    try {
      await notificationAPI.markAllAsRead();
      setNotifications(prev => prev.map(n => ({ ...n, read_at: new Date().toISOString() })));
      setUnreadCount(0);
    } catch (error) {
      console.error('Failed to mark all notifications as read', error);
    }
  };

  if (!user) return null;

  return (
    <div className="min-h-screen bg-gray-100">
      <header className="bg-white shadow">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center py-6">
            <h1 className="text-3xl font-bold text-gray-900">Project Dashboard</h1>
            <div className="flex items-center space-x-4">
              <span>Welcome, {user.email} ({user.role})</span>
              <button
                onClick={logout}
                className="bg-red-600 text-white px-4 py-2 rounded hover:bg-red-700"
              >
                Logout
              </button>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto py-6 sm:px-6 lg:px-8">
        <div className="px-4 py-6 sm:px-0">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {/* Projects */}
            <div className="bg-white overflow-hidden shadow rounded-lg">
              <div className="p-5">
                <h3 className="text-lg font-medium text-gray-900">Projects</h3>
                <div className="mt-2">
                  {projects.map(project => (
                    <div key={project.id} className="border-b py-2">
                      <p className="text-sm font-medium">{project.client.name}</p>
                      <p className="text-xs text-gray-500">{project._count.tasks} tasks</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Tasks */}
            <div className="bg-white overflow-hidden shadow rounded-lg">
              <div className="p-5">
                <h3 className="text-lg font-medium text-gray-900">My Tasks</h3>
                <div className="mt-2 space-y-2">
                  {tasks.slice(0, 5).map(task => (
                    <div key={task.id} className="border rounded p-3">
                      <p className="font-medium">{task.title}</p>
                      <p className="text-sm text-gray-600">{task.status} - {task.priority}</p>
                      <select
                        value={task.status}
                        onChange={(e) => handleTaskUpdate(task.id, e.target.value)}
                        className="mt-1 block w-full text-sm border-gray-300 rounded"
                      >
                        <option value="TO_DO">To Do</option>
                        <option value="IN_PROGRESS">In Progress</option>
                        <option value="IN_REVIEW">In Review</option>
                        <option value="DONE">Done</option>
                      </select>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Activity Feed */}
            <div className="bg-white overflow-hidden shadow rounded-lg">
              <div className="p-5">
                <h3 className="text-lg font-medium text-gray-900">Activity Feed</h3>
                <div className="mt-2 space-y-2 max-h-64 overflow-y-auto">
                  {activities.map(activity => (
                    <div key={activity.id} className="text-sm">
                      <p>
                        <span className="font-medium">{activity.actor_name}</span> moved{' '}
                        <span className="font-medium">{activity.task_title}</span> from{' '}
                        {activity.oldStatus} → {activity.newStatus}
                      </p>
                      <p className="text-xs text-gray-500">
                        {new Date(activity.timestamp).toLocaleString()}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Notifications */}
          <div className="mt-6 bg-white overflow-hidden shadow rounded-lg">
            <div className="p-5">
              <div className="flex justify-between items-center">
                <h3 className="text-lg font-medium text-gray-900">
                  Notifications ({unreadCount} unread)
                </h3>
                {unreadCount > 0 && (
                  <button
                    onClick={markAllNotificationsAsRead}
                    className="text-sm text-indigo-600 hover:text-indigo-500"
                  >
                    Mark all as read
                  </button>
                )}
              </div>
              <div className="mt-2 space-y-2 max-h-64 overflow-y-auto">
                {notifications.map(notification => (
                  <div
                    key={notification.id}
                    className={`p-3 border rounded ${!notification.read_at ? 'bg-blue-50' : ''}`}
                  >
                    <p className="text-sm">{notification.type.replace('_', ' ')}</p>
                    <p className="text-xs text-gray-500">
                      {new Date(notification.created_at).toLocaleString()}
                    </p>
                    {!notification.read_at && (
                      <button
                        onClick={() => markNotificationAsRead(notification.id)}
                        className="text-xs text-indigo-600 hover:text-indigo-500 mt-1"
                      >
                        Mark as read
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
};

export default Dashboard;