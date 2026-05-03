const express = require('express');
const authenticate = require('../middleware/auth');
const {
  getDashboard,
  getDashboardTasks,
  getDashboardProjects,
} = require('../controllers/dashboardController');

const router = express.Router();

// All dashboard routes require authentication
router.use(authenticate);

// GET /api/dashboard — main dashboard stats
router.get('/', getDashboard);

// GET /api/dashboard/tasks — user's assigned tasks
router.get('/tasks', getDashboardTasks);

// GET /api/dashboard/projects — projects with completion %
router.get('/projects', getDashboardProjects);

module.exports = router;
