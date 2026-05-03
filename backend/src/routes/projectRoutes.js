const express = require('express');
const { body } = require('express-validator');
const validate = require('../middleware/validate');
const authenticate = require('../middleware/auth');
const { requireProjectAdmin, requireProjectMember } = require('../middleware/rbac');
const {
  createProject,
  getProjects,
  getProjectById,
  updateProject,
  deleteProject,
  addMember,
  removeMember,
  changeMemberRole,
} = require('../controllers/projectController');

const router = express.Router();

// All routes require authentication
router.use(authenticate);

// GET /api/projects — list user's projects
router.get('/', getProjects);

// POST /api/projects — create project
router.post(
  '/',
  [
    body('name').trim().notEmpty().withMessage('Project name is required').isLength({ max: 100 }),
    body('description').optional().isLength({ max: 500 }).withMessage('Description max 500 chars'),
  ],
  validate,
  createProject
);

// GET /api/projects/:id — get project details
router.get('/:id', requireProjectMember, getProjectById);

// PUT /api/projects/:id — update project
router.put(
  '/:id',
  requireProjectAdmin,
  [
    body('name').optional().trim().isLength({ max: 100 }),
    body('description').optional().isLength({ max: 500 }),
  ],
  validate,
  updateProject
);

// DELETE /api/projects/:id — delete project
router.delete('/:id', requireProjectAdmin, deleteProject);

// POST /api/projects/:id/members — add member
router.post(
  '/:id/members',
  requireProjectAdmin,
  [
    body('userId').notEmpty().withMessage('userId is required').isUUID(),
    body('role').optional().isIn(['ADMIN', 'MEMBER']).withMessage('Role must be ADMIN or MEMBER'),
  ],
  validate,
  addMember
);

// DELETE /api/projects/:id/members/:userId — remove member
router.delete('/:id/members/:userId', requireProjectAdmin, removeMember);

// PATCH /api/projects/:id/members/:userId — change member role
router.patch(
  '/:id/members/:userId',
  requireProjectAdmin,
  [body('role').isIn(['ADMIN', 'MEMBER']).withMessage('Role must be ADMIN or MEMBER')],
  validate,
  changeMemberRole
);

module.exports = router;
