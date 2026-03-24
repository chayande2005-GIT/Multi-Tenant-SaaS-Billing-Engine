# Plan: Real-Time Project Dashboard with Role-Based Access

## TL;DR
Build a full-stack agency project management dashboard with WebSocket-powered real-time activity feeds, API-level role-based access control, and scheduled background jobs. The core challenge is implementing role-filtered real-time events with database-backed offline event recovery.

**Tech Recommendations:**
- Backend: Express (simpler setup, mature ecosystem for this scope)
- WebSocket: Socket.io (automatic fallbacks, built-in rooms for role filtering, presence tracking)
- Job Queue: node-cron (sufficient for simple overdue flagging; Bull if the system grows)
- ORM: Prisma (type-safe, migrations, excellent relation handling)

---

## Steps (by Implementation Phase)

### Phase 1: Foundation & Architecture
1. **Project Setup** (parallel)
   - Initialize Node.js + Express backend with TypeScript
   - Initialize React frontend with Vite + TypeScript
   - Set up PostgreSQL database with Docker Compose
   - Install Prisma, Socket.io, JWT libraries, validation libraries

2. **Database Schema Design**
   - Create User table (id, email, password_hash, role, created_at)
   - Create Role enum (ADMIN, PROJECT_MANAGER, DEVELOPER)
   - Create Client table (id, tenant_id, name, created_by)
   - Create Project table (id, client_id, created_by_id, created_at)
   - Create Task table (id, project_id, assigned_to_id, status, priority, due_date, created_at, updated_at)
   - Create ActivityLog table (id, user_id, task_id, action, before_state, after_state, created_at) — immutable
   - Create Notification table (id, user_id, actor_id, type, read_at, created_at)
   - Create WebSocketSession table (id, user_id, room, connected_at) — for presence tracking
   - **Foreign keys & indexes:** Project.client_id, Task.project_id, Task.assigned_to_id, ActivityLog.user_id, ActivityLog.task_id (filtered queries)
   - **Indexes on:** (user_id, read_at) for notifications, (task_id, created_at DESC) for activity feed, (project_id) for task queries

3. **Migration & Seed Script**
   - Create Prisma migrations for all tables
   - Build seed script creating: 1 Admin, 2 PMs, 4 Developers
   - Seed 3+ projects with 5+ tasks each in various statuses
   - Pre-seed at least 2 overdue tasks
   - Pre-seed activity log entries (task status changes)

### Phase 2: Authentication & Authorization
4. **JWT & Token Implementation** (*depends on Phase 1*)
   - Implement access token (15 min TTL) + refresh token (7 days, HttpOnly cookie)
   - Create JWT service (sign, verify, refresh)
   - Implement login endpoint returning access token + refresh token cookie
   - Implement refresh endpoint to issue new access token
   - Create middleware: `verifyToken()` (validates access token), `verifyRole(requiredRoles)` (validates role membership)

5. **Role-Based Access Control (API-level)**
   - Create authorization middleware that checks:
     - User role matches required role(s)
     - If PM accessing project: verify `user_id === project.created_by_id`
     - If Developer accessing task: verify `user_id === task.assigned_to_id`
   - Apply middleware to all protected routes — NOT optional
   - Return 403 (not 401) when authorization fails
   - Document this in code: "This check prevents token manipulation attacks"

### Phase 3: Core CRUD & Business Logic
6. **Project Management** (*depends on Phase 2*)
   - Admin: create project, list all projects, delete project
   - PM: create project, list own projects, update own projects, assign tasks
   - Developer: list projects with assigned tasks only
   - Each endpoint includes role middleware check

7. **Task Management** (*depends on Phase 2*)
   - Create task → validate assigned_to_id exists and is a DEVELOPER
   - Update task status → only assigned developer or PM can update
   - **Record activity log on status change:** INSERT into ActivityLog with before_state and after_state
   - List tasks with: status, priority, due_date filters (query params)
   - Ensure filters work as shareable URLs: `/tasks?status=IN_PROGRESS&priority=HIGH`

8. **Activity Log Service**
   - Create ActivityLogService to sanitize logged changes (never log sensitive data)
   - Implement query to fetch activity by scope:
     - Admin: all activities
     - PM: activities from projects they created
     - Developer: activities from tasks assigned to them

### Phase 4: Real-Time System (WebSocket)
9. **Socket.io Setup & Room Architecture** (*depends on Phase 2, 3*)
   - Initialize Socket.io with Express integration
   - Create Socket rooms by context:
     - `project:{id}` — all users viewing this project
     - `task:{id}` — all users viewing this specific task
     - `admin:feed` — admin only, global activity
     - `pm:{id}:feed` — PM only, their projects activity
     - `developer:{id}:feed` — developer only, assigned tasks activity
     - `presence` — all connected users (count)

10. **Activity Feed Broadcasting** (*depends on Phase 9*)
    - On task status update: emit event to `project:{id}` with formatted message
    - Message format: `{actor_name} moved {task_title} from {oldStatus} → {newStatus} · {timestamp}`
    - Filter before emitting:
      - Admin joins `admin:feed` → receives all updates
      - PM joins `pm:{id}:feed` → receives only from their projects
      - Developer joins `developer:{id}:feed` → receives only assigned tasks
    - **No filtering at emit time** — use Socket.io rooms to ensure only authorized users receive

11. **Offline Event Recovery** (*depends on Phase 10*)
    - On client reconnect: check ActivityLog for last 20 unread events matching their scope
    - Emit recovered events to client in a batch message
    - Client renders as "You missed X events" catchup block, then live events

12. **Presence Tracking** (*depends on Phase 9*)
    - On user connect: INSERT into WebSocketSession, emit user count update
    - On user disconnect: DELETE from WebSocketSession, emit count update
    - Dashboard real-time counter updated via presence events

### Phase 5: Background Jobs & Scheduled Tasks
13. **Overdue Task Scheduler** (*depends on Phase 3*)
    - Use node-cron to run daily at 2 AM:
      - Find tasks where due_date < TODAY and status != DONE and overdue_flag = false
      - Update overdue_flag = true
      - Emit event to notify relevant users
    - Add task_status enum: TO_DO, IN_PROGRESS, IN_REVIEW, DONE, OVERDUE (or keep separate flag)
    - Log scheduler runs for debugging

### Phase 6: Notifications
14. **Notification Creation** (*depends on Phase 6*)
    - On task assignment: create notification for assigned developer
    - On task status → IN_REVIEW: create notification for PM
    - Store in DB with: user_id, actor_id, type, read_at=null
    - Emit via WebSocket immediately

15. **Notification UI & Real-Time Updates** (*depends on Phase 8, 14*)
    - Endpoint: GET /notifications (with pagination) → returns unread count in header
    - Socket event on new notification: update unread badge real-time
    - Endpoint: PATCH /notifications/:id → mark single as read
    - Endpoint: PATCH /notifications/mark-all-read → mark all as read
    - Dropdown shows formatted notifications with read/unread visual state

### Phase 7: Frontend Implementation
16. **React Architecture & Setup**
    - Folder structure:
      ```
      src/
        pages/ (Login, Dashboard, ProjectDetail, etc.)
        components/ (TaskCard, ActivityFeed, etc.)
        hooks/ (useAuth, useSocket, useNotifications)
        services/ (api.ts for HTTP, socket.ts for WebSocket)
        store/ (Context or Zustand for auth state, user role)
        types/ (User, Project, Task, ActivityEvent)
      ```
    - Set up authentication context with access token + refresh logic

17. **Protected Routes & Role-Based Rendering**
    - Implement ProtectedRoute component checking stored user role
    - **Important:** Frontend role checks are UI-only; backend middleware is the source of truth
    - Route structure:
      - `/login` (public)
      - `/dashboard` (all authenticated users, different layouts per role)
      - `/projects/:id` (only if authorized)
      - `/tasks/:id` (only if developer assigned or admin)

18. **Dashboard Layouts** (*depends on Phase 7, 17*)
    - **Admin Dashboard:** total projects, task status breakdown, overdue count, live user count
    - **PM Dashboard:** their projects, task priority breakdown, tasks due this week
    - **Developer Dashboard:** assigned tasks sorted by priority, then due date

19. **Real-Time Feed UI** (*depends on Phase 9, 11, 16*)
    - Subscribe to Socket.io events on component mount
    - Display activity in real-time as events arrive
    - On reconnect, display "You missed X events" section with database-fetched events
    - Format: "Ravi moved Task #12 from In Progress → In Review · 2 mins ago"

20. **Notifications UI** (*depends on Phase 15, 19*)
    - Badge showing unread count
    - Dropdown menu with list of notifications
    - Mark individual/all as read

### Phase 8: Validation, Error Handling, and Polish
21. **Server-Side Validation**
    - Use zod or joi for request body validation on all endpoints
    - Return 400 with structured error: `{code: "INVALID_INPUT", fields: {email: "Invalid format"}}`

22. **Error Handling Middleware**
    - Catch-all error handler returning: `{code: "ERROR", message: "...", statusCode: 500}`
    - Never expose stack traces to client
    - Log errors server-side

23. **README & Documentation**
    - Local setup steps (Docker Compose for DB)
    - Database schema diagram (ASCII or linked tool)
    - Architectural decisions:
      - Why Express over Fastify
      - Why Socket.io over native WebSocket
      - Why node-cron over Bull
      - Token storage (HttpOnly cookie for refresh token, localStorage for access)
    - Known limitations (e.g., no timezone handling, no task history beyond status changes)
    - Indexing decisions explained

---

## Relevant Files
Upon completion, the project structure should be:
```
project-dashboard/
  backend/
    src/
      controllers/
      services/
      middleware/
      routes/
      types/
      database.ts (Prisma client)
    prisma/
      schema.prisma
      migrations/
    seed.ts
    .env.example
    tsconfig.json
    package.json
  frontend/
    src/
      pages/
      components/
      hooks/
      services/
      store/
      types/
    vite.config.ts
    tsconfig.json
    package.json
  docker-compose.yml
  README.md
```

---

## Verification
1. **Authentication**
   - Curl login endpoint, verify access token returned and refresh token in cookie
   - Try refresh endpoint, verify new access token issued
   - Try API with expired token, verify 401
   - Try API with developer token to access PM's project, verify 403

2. **Role-Based Access**
   - Developer logs in, verify they only see assigned tasks
   - Developer tries to fetch another project via direct URL, verify 403
   - PM creates project, verify only they can edit it
   - Admin sees all projects

3. **Real-Time Feed**
   - Open two browser windows (two developers, one PM)
   - Developer updates task status
   - Verify both developers see event in real-time
   - Verify PM sees the same event
   - Verify other PM does NOT see the event (different project)
   - Developer closes tab, waits 10 seconds, reconnects
   - Verify offline events are fetched and rendered

4. **Overdue Flagging**
   - Manually trigger cron job or set task due_date to yesterday
   - Run scheduler, verify task status changes to OVERDUE
   - Verify users assigned to that task/project receive notification

5. **Notifications**
   - Assign task to developer, verify notification appears in real-time
   - Developer updates task to IN_REVIEW, verify PM receives notification
   - Mark notification as read, verify badge updates real-time

6. **Seed Data**
   - Run seed script
   - Verify DB contains all expected users, projects, tasks, activity logs
   - Verify dashboard loads with pre-existing data

---

## Decisions
- **WebSocket choice: Socket.io** — Automatic fallback to long-polling, built-in room support for role filtering, presence tracking, production-ready
- **Job Queue: node-cron** — Sufficient for simple daily task. Bull would add complexity; revisit if system grows to complex workflows
- **ORM: Prisma** — Type-safe, excellent for filtering queries, auto-migrations, better than raw SQL for this scope
- **Token storage:** Access token in memory/localStorage (short-lived, frontend refreshes automatically), refresh token in HttpOnly cookie (secure, can't be stolen by XSS)
- **Role-filtering strategy:** Use Socket.io rooms rather than server-side event filtering to reduce computation
- **Activity log immutability:** Use database constraints (no UPDATE/DELETE triggers) to ensure audit trail integrity

---

## Further Considerations
1. **Timezone handling** — Should timestamps be stored in UTC and displayed in user's local timezone? Recommend: Store all as UTC, display as UTC with note. Advanced: Store user's preferred timezone and convert on fetch.
2. **Task history & change tracking** — Current plan logs only status changes. If PM needs full edit history (description, due date changes), expand ActivityLog to capture all fields. Trade-off: more DB writes.
3. **Scalability beyond MVP** — If system grows (100+ users), consider:
   - Moving from Socket.io to Redis adapter for horizontal scaling
   - Bull queue for async job processing
   - Switching cron to persistent job queue
   - Archiving old activity logs
