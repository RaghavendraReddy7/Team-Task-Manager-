const express = require('express');
const { body } = require('express-validator');
const validate = require('../middleware/validate');
const authenticate = require('../middleware/auth');
const { requireProjectMember } = require('../middleware/rbac');
const {
  getTasks,
  createTask,
  getTaskById,
  updateTask,
  updateTaskStatus,
  assignTask,
  deleteTask,
} = require('../controllers/taskController');

const router = express.Router();

// All routes require authentication
router.use(authenticate);

// GET /api/projects/:id/tasks — list tasks with filters
router.get('/projects/:id/tasks', requireProjectMember, getTasks);

// POST /api/projects/:id/tasks — create task
router.post(
  '/projects/:id/tasks',
  requireProjectMember,
  [
    body('title').trim().notEmpty().withMessage('Title is required').isLength({ max: 200 }),
    body('description').optional().isLength({ max: 2000 }),
    body('priority').optional().isIn(['LOW', 'MEDIUM', 'HIGH']).withMessage('Invalid priority'),
    body('dueDate').optional({ nullable: true }).isISO8601().withMessage('Invalid date format'),
    body('assigneeId').optional({ nullable: true }).isUUID(),
  ],
  validate,
  createTask
);

// GET /api/tasks/:id — get single task
router.get('/tasks/:id', getTaskById);

// PUT /api/tasks/:id — update task
router.put(
  '/tasks/:id',
  [
    body('title').optional().trim().isLength({ max: 200 }),
    body('description').optional().isLength({ max: 2000 }),
    body('priority').optional().isIn(['LOW', 'MEDIUM', 'HIGH']),
    body('dueDate').optional({ nullable: true }).isISO8601(),
  ],
  validate,
  updateTask
);

// PATCH /api/tasks/:id/status — change status
router.patch(
  '/tasks/:id/status',
  [body('status').isIn(['TODO', 'IN_PROGRESS', 'DONE']).withMessage('Invalid status')],
  validate,
  updateTaskStatus
);

// PATCH /api/tasks/:id/assign — assign task
router.patch(
  '/tasks/:id/assign',
  [body('assigneeId').optional({ nullable: true }).isUUID()],
  validate,
  assignTask
);

// DELETE /api/tasks/:id — delete task
router.delete('/tasks/:id', deleteTask);

module.exports = router;
