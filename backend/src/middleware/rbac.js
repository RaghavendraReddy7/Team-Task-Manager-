const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

/**
 * Require specific global roles (ADMIN or MEMBER)
 */
const requireRole = (...roles) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ error: 'Not authenticated' });
    }
    if (!roles.includes(req.user.role)) {
      return res.status(403).json({ error: 'Forbidden: insufficient role' });
    }
    next();
  };
};

/**
 * Require the user to be an ADMIN of the specified project.
 * Expects projectId in req.params.id or req.params.projectId
 */
const requireProjectAdmin = async (req, res, next) => {
  try {
    const projectId = req.params.id || req.params.projectId;
    if (!projectId) {
      return res.status(400).json({ error: 'Project ID is required' });
    }

    const membership = await prisma.projectMember.findUnique({
      where: {
        projectId_userId: {
          projectId,
          userId: req.user.id,
        },
      },
    });

    if (!membership || membership.role !== 'ADMIN') {
      return res.status(403).json({ error: 'Forbidden: project admin access required' });
    }

    req.projectMembership = membership;
    next();
  } catch (error) {
    next(error);
  }
};

/**
 * Require the user to be a MEMBER (any role) of the specified project.
 */
const requireProjectMember = async (req, res, next) => {
  try {
    const projectId = req.params.id || req.params.projectId;
    if (!projectId) {
      return res.status(400).json({ error: 'Project ID is required' });
    }

    const membership = await prisma.projectMember.findUnique({
      where: {
        projectId_userId: {
          projectId,
          userId: req.user.id,
        },
      },
    });

    if (!membership) {
      return res.status(403).json({ error: 'Forbidden: you are not a member of this project' });
    }

    req.projectMembership = membership;
    next();
  } catch (error) {
    next(error);
  }
};

module.exports = { requireRole, requireProjectAdmin, requireProjectMember };
