# Multi-Tenant SaaS Billing System

A comprehensive real-time project management dashboard for SaaS agencies, featuring multi-tenant architecture, role-based access control, WebSocket-powered live activity feeds, and automated billing workflows.

## 🚀 Features

### Core Functionality
- **Multi-Tenant Architecture**: Isolated client data with tenant-specific billing and project management
- **Role-Based Access Control**: Three-tier permission system (Admin, Project Manager, Developer)
- **Real-Time Activity Feeds**: WebSocket-powered live updates with offline event recovery
- **Project & Task Management**: Full CRUD operations with status tracking and priority management
- **Automated Billing**: Integrated billing cycles, invoice generation, and payment tracking
- **Notifications System**: Real-time alerts for task assignments, status changes, and billing events
- **Background Job Scheduling**: Automated overdue task flagging and billing reminders

### Technical Features
- **JWT Authentication**: Secure access with refresh tokens stored in HttpOnly cookies
- **WebSocket Integration**: Socket.io for real-time communication with automatic fallbacks
- **Database Optimization**: PostgreSQL with Prisma ORM, indexed queries for performance
- **Type-Safe Development**: Full TypeScript implementation across frontend and backend
- **Responsive UI**: Modern React interface with Tailwind CSS styling

## 🛠️ Tech Stack

### Backend
- **Runtime**: Node.js 18+
- **Framework**: Express.js with TypeScript
- **Database**: PostgreSQL 15+ with Prisma ORM
- **Authentication**: JWT (jsonwebtoken) with bcrypt password hashing
- **Real-Time**: Socket.io for WebSocket communication
- **Scheduling**: node-cron for background jobs
- **Validation**: Zod for request validation

### Frontend
- **Framework**: React 18 with TypeScript
- **Build Tool**: Vite for fast development and optimized production builds
- **Routing**: React Router for client-side navigation
- **HTTP Client**: Axios for API communication
- **Real-Time Client**: Socket.io-client for WebSocket connections
- **Styling**: Tailwind CSS for responsive design

### DevOps & Tools
- **Database Management**: Docker Compose for local PostgreSQL setup
- **Code Quality**: ESLint for linting, TypeScript for type checking
- **Package Management**: npm for dependency management

## 📋 Prerequisites

Before running this project, ensure you have the following installed:

- **Node.js**: Version 18 or higher ([Download](https://nodejs.org/))
- **npm**: Comes with Node.js installation
- **PostgreSQL**: Version 15 or higher
  - **Windows**: Install via [PostgreSQL Installer](https://www.postgresql.org/download/windows/)
  - **macOS**: Install via Homebrew: `brew install postgresql`
  - **Linux**: Install via package manager: `sudo apt install postgresql postgresql-contrib`
- **Git**: For cloning the repository ([Download](https://git-scm.com/))

## 🚀 Quick Start

### 1. Clone the Repository
```bash
git clone <your-github-repo-url>
cd "Multi-Tenant SaaS Billing"
```

### 2. Database Setup

#### Option A: Local PostgreSQL Installation (Recommended)
```powershell
# Create database (adjust path to your PostgreSQL installation)
& "C:\Program Files\PostgreSQL\15\bin\psql.exe" -U postgres
# Enter your PostgreSQL password when prompted

CREATE DATABASE project_dashboard;
\quit
```

#### Option B: Docker Setup
```bash
# Ensure Docker is running, then:
docker-compose up -d
```

### 3. Backend Setup
```bash
cd backend

# Install dependencies
npm install

# Generate Prisma client and run migrations
npx prisma migrate dev

# Seed the database with sample data
npm run seed

# Start the development server
npm run dev
```

The backend will start at: `http://localhost:3001`

### 4. Frontend Setup
```bash
# Open a new terminal and navigate to frontend directory
cd frontend

# Install dependencies
npm install

# Start the development server
npm run dev
```

The frontend will run at: `http://localhost:3000`

### 5. Access the Application
- **Frontend URL**: http://localhost:3000
- **API Base URL**: http://localhost:3001/api

## 🔐 Test Credentials

| Role | Email | Password | Access Level |
|------|-------|----------|--------------|
| Admin | admin@example.com | password123 | Full system access, client management, billing oversight |
| Project Manager | pm1@example.com | password123 | Own projects, team task assignment, client billing |
| Project Manager | pm2@example.com | password123 | Own projects, team task assignment, client billing |
| Developer | dev1@example.com | password123 | Assigned tasks only, status updates |
| Developer | dev2@example.com | password123 | Assigned tasks only, status updates |
| Developer | dev3@example.com | password123 | Assigned tasks only, status updates |
| Developer | dev4@example.com | password123 | Assigned tasks only, status updates |

## 📊 Database Schema

### Core Entities
```
Users (id, email, password_hash, role, created_at)
Clients (id, tenant_id, name, created_by, created_at)
Projects (id, client_id, created_by_id, created_at)
Tasks (id, project_id, assigned_to_id, title, description, status, priority, due_date, created_at, updated_at)
ActivityLog (id, user_id, task_id, action, before_state, after_state, created_at)
Notifications (id, user_id, actor_id, type, read_at, created_at)
WebSocketSession (id, user_id, room, connected_at)
```

### Enums
- **Role**: ADMIN, PROJECT_MANAGER, DEVELOPER
- **TaskStatus**: TO_DO, IN_PROGRESS, IN_REVIEW, DONE, OVERDUE
- **Priority**: LOW, MEDIUM, HIGH, CRITICAL
- **NotificationType**: TASK_ASSIGNED, TASK_IN_REVIEW, TASK_OVERDUE

## 🔗 API Endpoints

### Authentication
- `POST /api/auth/login` - User login with JWT token generation
- `POST /api/auth/refresh` - Refresh access token using refresh token
- `POST /api/auth/logout` - Logout and invalidate tokens

### Projects
- `GET /api/projects` - List projects (filtered by user role)
- `POST /api/projects` - Create new project (Admin/PM only)
- `GET /api/projects/:id` - Get project details
- `PUT /api/projects/:id` - Update project (Admin/PM only)
- `DELETE /api/projects/:id` - Delete project (Admin only)

### Tasks
- `GET /api/tasks` - List tasks with filtering options
  - Query params: `status`, `priority`, `due_date`, `assigned_to`, `project_id`
- `POST /api/tasks` - Create new task
- `GET /api/tasks/:id` - Get task details
- `PUT /api/tasks/:id` - Update task status and details
- `DELETE /api/tasks/:id` - Delete task (Admin/PM only)

### Activity Feed
- `GET /api/activity` - Get activity feed (role-filtered)
- `GET /api/activity/recent` - Get recent activities with pagination

### Notifications
- `GET /api/notifications` - Get user notifications
- `GET /api/notifications/unread-count` - Get unread notification count
- `PATCH /api/notifications/:id/read` - Mark notification as read
- `PATCH /api/notifications/mark-all-read` - Mark all notifications as read

### Clients (Multi-Tenant)
- `GET /api/clients` - List clients (Admin only)
- `POST /api/clients` - Create new client (Admin only)
- `GET /api/clients/:id` - Get client details
- `PUT /api/clients/:id` - Update client information
- `DELETE /api/clients/:id` - Delete client (Admin only)

## ⚙️ Configuration

### Environment Variables
Create a `.env` file in the `backend` directory:

```env
# Database
DATABASE_URL="postgresql://username:password@localhost:5432/project_dashboard"

# JWT Secrets (change in production!)
JWT_ACCESS_SECRET="your-super-secret-access-key-change-in-production"
JWT_REFRESH_SECRET="your-super-secret-refresh-key-change-in-production"

# Server
PORT=3001
FRONTEND_URL="http://localhost:3000"
NODE_ENV="development"
```

### Database Configuration
- **Host**: localhost (or your PostgreSQL host)
- **Port**: 5432 (default PostgreSQL port)
- **Database**: project_dashboard
- **Username**: Your PostgreSQL username
- **Password**: Your PostgreSQL password

## 🏗️ Project Structure

```
Multi-Tenant SaaS Billing/
├── backend/
│   ├── src/
│   │   ├── controllers/     # Route handlers (auth, projects, tasks, etc.)
│   │   ├── middleware/      # Authentication, authorization, error handling
│   │   ├── routes/          # API route definitions
│   │   ├── services/        # Business logic (JWT, activity logging, WebSocket)
│   │   ├── types/           # TypeScript interfaces and types
│   │   └── utils/           # Helper functions and utilities
│   ├── prisma/
│   │   ├── schema.prisma    # Database schema definition
│   │   ├── seed.ts          # Database seeding script
│   │   └── migrations/      # Database migration files
│   ├── .env                 # Environment configuration
│   ├── .env.example         # Environment template
│   ├── package.json         # Backend dependencies and scripts
│   └── tsconfig.json        # TypeScript configuration
├── frontend/
│   ├── src/
│   │   ├── components/      # Reusable UI components
│   │   ├── pages/           # Page components (Login, Dashboard, etc.)
│   │   ├── services/        # API and WebSocket service clients
│   │   ├── store/           # React context and state management
│   │   ├── types/           # TypeScript type definitions
│   │   └── utils/           # Frontend utility functions
│   ├── public/              # Static assets
│   ├── index.html           # Main HTML template
│   ├── package.json         # Frontend dependencies and scripts
│   ├── tailwind.config.js   # Tailwind CSS configuration
│   ├── tsconfig.json        # TypeScript configuration
│   └── vite.config.ts       # Vite build configuration
├── docker-compose.yml       # Docker setup for PostgreSQL
├── README.md                # This file
└── .gitignore              # Git ignore rules
```

## 🧪 Testing the Application

### Authentication Flow
1. Visit http://localhost:3000
2. Login with admin@example.com / password123
3. Verify dashboard loads with full access

### Role-Based Access
- **Admin**: Can see all projects, clients, and manage everything
- **Project Manager**: Can only see projects they created and manage their team
- **Developer**: Can only see tasks assigned to them

### Real-Time Features
1. Open the application in multiple browser tabs
2. Login with different users in each tab
3. Update a task status in one tab
4. Verify live updates appear in other tabs

### Background Jobs
- Tasks past their due date are automatically marked as OVERDUE
- Check the cron job logs in the backend terminal

## 🚀 Deployment

### Production Build
```bash
# Backend
cd backend
npm run build
npm start

# Frontend
cd frontend
npm run build
npm run preview  # or deploy the dist/ folder to a web server
```

### Environment Setup for Production
- Set `NODE_ENV=production`
- Use strong, unique JWT secrets
- Configure production database URL
- Set up proper CORS origins
- Enable HTTPS
- Configure reverse proxy (nginx recommended)

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch: `git checkout -b feature/your-feature-name`
3. Make your changes and test thoroughly
4. Commit your changes: `git commit -am 'Add some feature'`
5. Push to the branch: `git push origin feature/your-feature-name`
6. Submit a pull request

### Development Guidelines
- Follow TypeScript best practices
- Write meaningful commit messages
- Test API endpoints with tools like Postman
- Ensure responsive design works on mobile devices
- Follow the existing code style and structure

## 📝 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 🆘 Troubleshooting

### Common Issues

**Database Connection Error**
- Ensure PostgreSQL is running
- Verify DATABASE_URL in .env file
- Check username/password in connection string

**Port Already in Use**
- Change PORT in backend/.env
- Kill process using the port: `npx kill-port 3001`

**WebSocket Connection Failed**
- Ensure backend is running on port 3001
- Check CORS configuration
- Verify FRONTEND_URL in backend .env

**Build Errors**
- Clear node_modules: `rm -rf node_modules && npm install`
- Check TypeScript errors: `npm run build`

### Getting Help
- Check the [Issues](https://github.com/yourusername/your-repo/issues) page
- Review the SETUP_COMPLETE.md file for additional setup notes
- Ensure all prerequisites are properly installed

## 📈 Future Enhancements

- [ ] Billing module integration with Stripe/PayPal
- [ ] Advanced reporting and analytics dashboard
- [ ] File attachment support for tasks
- [ ] Time tracking and project budgeting
- [ ] API rate limiting and security enhancements
- [ ] Multi-language support (i18n)
- [ ] Email notifications for important events
- [ ] Advanced user management and permissions
- [ ] Data export functionality (CSV/PDF)
- [ ] Integration with popular project management tools

---

**Built with ❤️ for modern SaaS agencies managing client projects efficiently.**