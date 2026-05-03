# 📋 Team Task Manager (TaskFlow)

> A full-stack team collaboration platform for managing projects and tasks with role-based access control.

![Node.js](https://img.shields.io/badge/Node.js-18+-339933?logo=node.js&logoColor=white)
![React](https://img.shields.io/badge/React-18+-61DAFB?logo=react&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-15+-336791?logo=postgresql&logoColor=white)
![Prisma](https://img.shields.io/badge/Prisma-ORM-2D3748?logo=prisma&logoColor=white)

---

## ✨ Features

- **Authentication** — JWT-based signup, login, and protected routes
- **Role-Based Access Control** — Admin vs Member at global and project level
- **Projects** — Create, update, delete projects with team member management
- **Tasks** — Full CRUD with status tracking (To Do → In Progress → Done), priority levels, due dates
- **Task Assignment** — Admins can assign/reassign tasks to team members
- **Dashboard** — Overview stats, overdue alerts, recent tasks at a glance
- **Filters** — Filter tasks by status, priority, and overdue status
- **Responsive UI** — Premium dark-themed interface that works on all devices

---

## 🛠️ Tech Stack

| Layer | Technology |
|---|---|
| Backend | Node.js + Express |
| Database | PostgreSQL |
| ORM | Prisma |
| Auth | JWT + bcrypt |
| Frontend | React + Vite |
| Styling | Vanilla CSS (custom dark theme) |
| Deployment | Railway |

---

## 🚀 Local Setup

### Prerequisites
- Node.js 18+
- PostgreSQL running locally (or a remote DB URL)

### 1. Clone the repo
```bash
git clone <your-repo-url>
cd team-task-manager
```

### 2. Backend setup
```bash
cd backend
npm install
```

Create a `.env` file:
```env
DATABASE_URL=postgresql://postgres:password@localhost:5432/team_task_manager
JWT_SECRET=your_super_secret_32char_string_here
PORT=3000
NODE_ENV=development
FRONTEND_URL=http://localhost:5173
```

Run Prisma migrations:
```bash
npx prisma migrate dev --name init
```

Start the server:
```bash
npm run dev
```

### 3. Frontend setup
```bash
cd frontend
npm install
```

Create a `.env` file:
```env
VITE_API_URL=http://localhost:3000/api
```

Start the dev server:
```bash
npm run dev
```

---

## 📡 API Endpoints

### Auth
| Method | Route | Auth | Description |
|---|---|---|---|
| POST | /api/auth/signup | No | Register new user |
| POST | /api/auth/login | No | Login, get JWT |
| GET | /api/auth/me | Yes | Get current user |
| POST | /api/auth/logout | Yes | Logout |

### Projects
| Method | Route | Auth | Description |
|---|---|---|---|
| GET | /api/projects | Auth | List user's projects |
| POST | /api/projects | Auth | Create project |
| GET | /api/projects/:id | Member | Project details |
| PUT | /api/projects/:id | Admin | Update project |
| DELETE | /api/projects/:id | Admin | Delete project |
| POST | /api/projects/:id/members | Admin | Add member |
| DELETE | /api/projects/:id/members/:userId | Admin | Remove member |
| PATCH | /api/projects/:id/members/:userId | Admin | Change role |

### Tasks
| Method | Route | Auth | Description |
|---|---|---|---|
| GET | /api/projects/:id/tasks | Member | List tasks (with filters) |
| POST | /api/projects/:id/tasks | Member | Create task |
| GET | /api/tasks/:id | Member | Get task |
| PUT | /api/tasks/:id | Member | Update task |
| PATCH | /api/tasks/:id/status | Assignee/Admin | Change status |
| PATCH | /api/tasks/:id/assign | Admin | Assign task |
| DELETE | /api/tasks/:id | Admin | Delete task |

### Dashboard
| Method | Route | Auth | Description |
|---|---|---|---|
| GET | /api/dashboard | Auth | Stats overview |
| GET | /api/dashboard/tasks | Auth | My assigned tasks |
| GET | /api/dashboard/projects | Auth | Projects with completion % |

---

## 📸 Screenshots

*Add screenshots here*

---

## 📝 License

MIT License
