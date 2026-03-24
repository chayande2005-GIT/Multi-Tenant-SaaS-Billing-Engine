"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const client_1 = require("@prisma/client");
const bcryptjs_1 = __importDefault(require("bcryptjs"));
const prisma = new client_1.PrismaClient();
async function main() {
    // Hash password
    const passwordHash = await bcryptjs_1.default.hash('password123', 10);
    // Create users
    const admin = await prisma.user.create({
        data: {
            email: 'admin@example.com',
            password_hash: passwordHash,
            role: 'ADMIN',
        },
    });
    const pm1 = await prisma.user.create({
        data: {
            email: 'pm1@example.com',
            password_hash: passwordHash,
            role: 'PROJECT_MANAGER',
        },
    });
    const pm2 = await prisma.user.create({
        data: {
            email: 'pm2@example.com',
            password_hash: passwordHash,
            role: 'PROJECT_MANAGER',
        },
    });
    const dev1 = await prisma.user.create({
        data: {
            email: 'dev1@example.com',
            password_hash: passwordHash,
            role: 'DEVELOPER',
        },
    });
    const dev2 = await prisma.user.create({
        data: {
            email: 'dev2@example.com',
            password_hash: passwordHash,
            role: 'DEVELOPER',
        },
    });
    const dev3 = await prisma.user.create({
        data: {
            email: 'dev3@example.com',
            password_hash: passwordHash,
            role: 'DEVELOPER',
        },
    });
    const dev4 = await prisma.user.create({
        data: {
            email: 'dev4@example.com',
            password_hash: passwordHash,
            role: 'DEVELOPER',
        },
    });
    // Create clients
    const client1 = await prisma.client.create({
        data: {
            tenant_id: 'tenant1',
            name: 'Client One',
            created_by: admin.id,
        },
    });
    const client2 = await prisma.client.create({
        data: {
            tenant_id: 'tenant2',
            name: 'Client Two',
            created_by: admin.id,
        },
    });
    // Create projects
    const project1 = await prisma.project.create({
        data: {
            client_id: client1.id,
            created_by_id: pm1.id,
        },
    });
    const project2 = await prisma.project.create({
        data: {
            client_id: client1.id,
            created_by_id: pm1.id,
        },
    });
    const project3 = await prisma.project.create({
        data: {
            client_id: client2.id,
            created_by_id: pm2.id,
        },
    });
    // Create tasks
    const task1 = await prisma.task.create({
        data: {
            project_id: project1.id,
            assigned_to_id: dev1.id,
            title: 'Task 1',
            description: 'Description for task 1',
            status: 'TO_DO',
            priority: 'HIGH',
            due_date: new Date('2024-12-01'),
        },
    });
    const task2 = await prisma.task.create({
        data: {
            project_id: project1.id,
            assigned_to_id: dev1.id,
            title: 'Task 2',
            description: 'Description for task 2',
            status: 'IN_PROGRESS',
            priority: 'MEDIUM',
            due_date: new Date('2024-11-15'), // Overdue
        },
    });
    const task3 = await prisma.task.create({
        data: {
            project_id: project1.id,
            assigned_to_id: dev2.id,
            title: 'Task 3',
            description: 'Description for task 3',
            status: 'IN_REVIEW',
            priority: 'LOW',
            due_date: new Date('2024-12-10'),
        },
    });
    const task4 = await prisma.task.create({
        data: {
            project_id: project1.id,
            assigned_to_id: dev2.id,
            title: 'Task 4',
            description: 'Description for task 4',
            status: 'DONE',
            priority: 'CRITICAL',
            due_date: new Date('2024-11-20'), // Overdue
        },
    });
    const task5 = await prisma.task.create({
        data: {
            project_id: project1.id,
            assigned_to_id: dev3.id,
            title: 'Task 5',
            description: 'Description for task 5',
            status: 'TO_DO',
            priority: 'MEDIUM',
            due_date: new Date('2024-12-05'),
        },
    });
    const task6 = await prisma.task.create({
        data: {
            project_id: project2.id,
            assigned_to_id: dev4.id,
            title: 'Task 6',
            description: 'Description for task 6',
            status: 'IN_PROGRESS',
            priority: 'HIGH',
            due_date: new Date('2024-12-15'),
        },
    });
    // Create activity logs
    await prisma.activityLog.create({
        data: {
            user_id: dev1.id,
            task_id: task1.id,
            action: 'status_change',
            before_state: 'TO_DO',
            after_state: 'IN_PROGRESS',
        },
    });
    await prisma.activityLog.create({
        data: {
            user_id: dev2.id,
            task_id: task3.id,
            action: 'status_change',
            before_state: 'IN_PROGRESS',
            after_state: 'IN_REVIEW',
        },
    });
    await prisma.activityLog.create({
        data: {
            user_id: dev4.id,
            task_id: task4.id,
            action: 'status_change',
            before_state: 'IN_PROGRESS',
            after_state: 'DONE',
        },
    });
    console.log('Seed data created successfully');
}
main()
    .catch((e) => {
    console.error(e);
    process.exit(1);
})
    .finally(async () => {
    await prisma.$disconnect();
});
