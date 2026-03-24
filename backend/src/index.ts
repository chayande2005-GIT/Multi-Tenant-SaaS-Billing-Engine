import express from 'express';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import { createServer } from 'http';
import { Server } from 'socket.io';
import cron from 'node-cron';
import dotenv from 'dotenv';

dotenv.config();

import authRoutes from './routes/auth';
import projectRoutes from './routes/project';
import taskRoutes from './routes/task';
import activityRoutes from './routes/activity';
import notificationRoutes from './routes/notification';
import { errorHandler } from './middleware/errorHandler';
import prisma from './database';

const app = express();
const server = createServer(app);
const io = new Server(server, {
  cors: {
    origin: process.env.FRONTEND_URL || 'http://localhost:3000',
    credentials: true,
  },
});

app.use(cors({
  origin: process.env.FRONTEND_URL || 'http://localhost:3000',
  credentials: true,
}));
app.use(express.json());
app.use(cookieParser());

app.use('/api/auth', authRoutes);
app.use('/api/projects', projectRoutes);
app.use('/api/tasks', taskRoutes);
app.use('/api/activity', activityRoutes);
app.use('/api/notifications', notificationRoutes);

app.use(errorHandler);

// Socket.io setup
io.on('connection', (socket) => {
  console.log('User connected:', socket.id);

  socket.on('join', (rooms: string[]) => {
    rooms.forEach(room => socket.join(room));
  });

  socket.on('leave', (rooms: string[]) => {
    rooms.forEach(room => socket.leave(room));
  });

  socket.on('disconnect', () => {
    console.log('User disconnected:', socket.id);
  });
});

// Overdue task scheduler
cron.schedule('0 2 * * *', async () => {
  console.log('Running overdue task check...');
  try {
    const overdueTasks = await prisma.task.findMany({
      where: {
        due_date: { lt: new Date() },
        status: { not: 'DONE' },
      },
      include: { assigned_to: true, project: true },
    });

    for (const task of overdueTasks) {
      await prisma.task.update({
        where: { id: task.id },
        data: { status: 'OVERDUE' },
      });

      // Notify assigned developer and PM
      if (task.assigned_to_id) {
        await prisma.notification.create({
          data: {
            user_id: task.assigned_to_id,
            actor_id: task.project.created_by_id,
            type: 'TASK_OVERDUE',
          },
        });
        io.to(`user:${task.assigned_to_id}`).emit('notification', {
          type: 'TASK_OVERDUE',
          message: `Task "${task.title}" is now overdue`,
        });
      }

      if (task.project.created_by_id) {
        await prisma.notification.create({
          data: {
            user_id: task.project.created_by_id,
            actor_id: task.assigned_to_id || task.project.created_by_id,
            type: 'TASK_OVERDUE',
          },
        });
        io.to(`user:${task.project.created_by_id}`).emit('notification', {
          type: 'TASK_OVERDUE',
          message: `Task "${task.title}" in your project is now overdue`,
        });
      }
    }

    console.log(`Marked ${overdueTasks.length} tasks as overdue`);
  } catch (error) {
    console.error('Error in overdue task scheduler:', error);
  }
});

// Export io for use in controllers
export { io };

const PORT = process.env.PORT || 3001;
server.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});