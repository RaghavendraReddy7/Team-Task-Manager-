const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

/**
 * POST /api/projects
 * Create a new project — creator is automatically added as ADMIN member
 */
const createProject = async (req, res, next) => {
  try {
    const { name, description } = req.body;

    const project = await prisma.project.create({
      data: {
        name,
        description,
        ownerId: req.user.id,
        members: {
          create: {
            userId: req.user.id,
            role: 'ADMIN',
          },
        },
      },
      include: {
        owner: { select: { id: true, name: true, email: true } },
        members: {
          include: { user: { select: { id: true, name: true, email: true } } },
        },
      },
    });

    res.status(201).json({ message: 'Project created', project });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/projects
 * List projects the current user is a member of
 */
const getProjects = async (req, res, next) => {
  try {
    const projects = await prisma.project.findMany({
      where: {
        members: {
          some: { userId: req.user.id },
        },
      },
      include: {
        owner: { select: { id: true, name: true, email: true } },
        _count: { select: { tasks: true, members: true } },
        tasks: {
          select: { status: true },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    // Add completion percentage
    const projectsWithStats = projects.map((p) => {
      const totalTasks = p.tasks.length;
      const doneTasks = p.tasks.filter((t) => t.status === 'DONE').length;
      const completionPercent = totalTasks > 0 ? Math.round((doneTasks / totalTasks) * 100) : 0;
      const { tasks, ...rest } = p;
      return { ...rest, completionPercent, taskStats: { total: totalTasks, done: doneTasks } };
    });

    res.json({ projects: projectsWithStats });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/projects/:id
 * Get project details including members and task counts
 */
const getProjectById = async (req, res, next) => {
  try {
    const { id } = req.params;

    const project = await prisma.project.findUnique({
      where: { id },
      include: {
        owner: { select: { id: true, name: true, email: true } },
        members: {
          include: {
            user: { select: { id: true, name: true, email: true, role: true } },
          },
        },
        tasks: {
          include: {
            assignee: { select: { id: true, name: true, email: true } },
          },
          orderBy: { createdAt: 'desc' },
        },
        _count: { select: { tasks: true, members: true } },
      },
    });

    if (!project) {
      return res.status(404).json({ error: 'Project not found' });
    }

    // Check if user is a member
    const isMember = project.members.some((m) => m.userId === req.user.id);
    if (!isMember) {
      return res.status(403).json({ error: 'You are not a member of this project' });
    }

    // Add stats
    const totalTasks = project.tasks.length;
    const doneTasks = project.tasks.filter((t) => t.status === 'DONE').length;
    const completionPercent = totalTasks > 0 ? Math.round((doneTasks / totalTasks) * 100) : 0;

    res.json({ project: { ...project, completionPercent } });
  } catch (error) {
    next(error);
  }
};

/**
 * PUT /api/projects/:id
 * Update project details (project admin only)
 */
const updateProject = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { name, description } = req.body;

    const project = await prisma.project.update({
      where: { id },
      data: { name, description },
      include: {
        owner: { select: { id: true, name: true, email: true } },
      },
    });

    res.json({ message: 'Project updated', project });
  } catch (error) {
    next(error);
  }
};

/**
 * DELETE /api/projects/:id
 * Delete project and cascade delete tasks (project admin only)
 */
const deleteProject = async (req, res, next) => {
  try {
    const { id } = req.params;

    await prisma.project.delete({ where: { id } });

    res.json({ message: 'Project deleted successfully' });
  } catch (error) {
    next(error);
  }
};

/**
 * POST /api/projects/:id/members
 * Add a member to a project (project admin only)
 */
const addMember = async (req, res, next) => {
  try {
    const { id: projectId } = req.params;
    const { userId, role } = req.body;

    // Check user exists
    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    // Check if already a member
    const existing = await prisma.projectMember.findUnique({
      where: { projectId_userId: { projectId, userId } },
    });
    if (existing) {
      return res.status(409).json({ error: 'User is already a member of this project' });
    }

    const member = await prisma.projectMember.create({
      data: {
        projectId,
        userId,
        role: role || 'MEMBER',
      },
      include: {
        user: { select: { id: true, name: true, email: true, role: true } },
      },
    });

    res.status(201).json({ message: 'Member added', member });
  } catch (error) {
    next(error);
  }
};

/**
 * DELETE /api/projects/:id/members/:userId
 * Remove a member from a project (project admin only)
 */
const removeMember = async (req, res, next) => {
  try {
    const { id: projectId, userId } = req.params;

    // Prevent removing yourself if you're the owner
    const project = await prisma.project.findUnique({ where: { id: projectId } });
    if (project.ownerId === userId) {
      return res.status(400).json({ error: 'Cannot remove the project owner' });
    }

    await prisma.projectMember.delete({
      where: { projectId_userId: { projectId, userId } },
    });

    // Also unassign any tasks assigned to this user in this project
    await prisma.task.updateMany({
      where: { projectId, assigneeId: userId },
      data: { assigneeId: null },
    });

    res.json({ message: 'Member removed' });
  } catch (error) {
    next(error);
  }
};

/**
 * PATCH /api/projects/:id/members/:userId
 * Change member role (project admin only)
 */
const changeMemberRole = async (req, res, next) => {
  try {
    const { id: projectId, userId } = req.params;
    const { role } = req.body;

    if (!['ADMIN', 'MEMBER'].includes(role)) {
      return res.status(400).json({ error: 'Role must be ADMIN or MEMBER' });
    }

    const member = await prisma.projectMember.update({
      where: { projectId_userId: { projectId, userId } },
      data: { role },
      include: {
        user: { select: { id: true, name: true, email: true } },
      },
    });

    res.json({ message: 'Member role updated', member });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  createProject,
  getProjects,
  getProjectById,
  updateProject,
  deleteProject,
  addMember,
  removeMember,
  changeMemberRole,
};
