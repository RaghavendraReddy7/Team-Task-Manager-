const express = require('express');
const authenticate = require('../middleware/auth');
const { getUsers } = require('../controllers/userController');

const router = express.Router();

// All user routes require authentication
router.use(authenticate);

// GET /api/users — list/search users
router.get('/', getUsers);

module.exports = router;
