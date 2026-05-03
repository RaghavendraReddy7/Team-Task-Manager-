const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

/**
 * GET /api/projects/:id/tasks
 * List tasks with optional filters: status, priority, assigneeId, overdue
 */
const getTasks = async (req, res, next) => {
  try {
    const { id: projectId } = req.params;
    const { status, priority, assigneeId, overdue } = req.query;

    const where = { projectId };

    if (status) where.status = status;
    if (priority) where.priority = priority;
    if (assigneeId) where.assigneeId = assigneeId;
    if (overdue === 'true') {
      where.dueDate = { lt: new Date() };
      where.status = { not: 'DONE' };
    }

    const tasks = await prisma.task.findMany({
      where,
      include: {
        assignee: { select: { id: true, name: true, email: true } },
        project: { select: { id: true, name: true } },
      },
      orderBy: [{ priority: 'desc' }, { dueDate: 'asc' }, { createdAt: 'desc' }],
    });

    res.json({ tasks });
  } catch (error) {
    next(error);
  }
};

/**
 * POST /api/projects/:id/tasks
 * Create a task in a project
 */
const createTask = async (req, res, next) => {
  try {
    const { id: projectId } = req.params;
    const { title, description, priority, dueDate, assigneeId } = req.body;

    // If assigneeId is provided, verify they are a project member
    if (assigneeId) {
      const membership = await prisma.projectMember.findUnique({
        where: { projectId_userId: { projectId, userId: assigneeId } },
      });
      if (!membership) {
        return res.status(400).json({ error: 'Assignee must be a project member' });
      }
    }

    const task = await prisma.task.create({
      data: {
        title,
        description,
        priority: priority || 'MEDIUM',
        status: 'TODO',
        dueDate: dueDate ? new Date(dueDate) : null,
        projectId,
        assigneeId: assigneeId || null,
      },
      include: {
        assignee: { select: { id: true, name: true, email: true } },
        project: { select: { id: true, name: true } },
      },
    });

    res.status(201).json({ message: 'Task created', task });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/tasks/:id
 * Get single task details
 */
const getTaskById = async (req, res, next) => {
  try {
    const { id } = req.params;

    const task = await prisma.task.findUnique({
      where: { id },
      include: {
        assignee: { select: { id: true, name: true, email: true } },
        project: {
          select: {
            id: true,
            name: true,
            members: {
              include: {
                user: { select: { id: true, name: true, email: true } },
              },
            },
          },
        },
      },
    });

    if (!task) {
      return res.status(404).json({ error: 'Task not found' });
    }

    // Check if user is a project member
    const isMember = task.project.members.some((m) => m.userId === req.user.id);
    if (!isMember) {
      return res.status(403).json({ error: 'You are not a member of this project' });
    }

    res.json({ task });
  } catch (error) {
    next(error);
  }
};

/**
 * PUT /api/tasks/:id
 * Update task (title, description, priority, dueDate)
 */
const updateTask = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { title, description, priority, dueDate } = req.body;

    // Check task exists
    const existing = await prisma.task.findUnique({ where: { id } });
    if (!existing) {
      return res.status(404).json({ error: 'Task not found' });
    }

    // Verify user is a project member
    const membership = await prisma.projectMember.findUnique({
      where: {
        projectId_userId: {
          projectId: existing.projectId,
          userId: req.user.id,
        },
      },
    });
    if (!membership) {
      return res.status(403).json({ error: 'You are not a member of this project' });
    }

    const task = await prisma.task.update({
      where: { id },
      data: {
        ...(title && { title }),
        ...(description !== undefined && { description }),
        ...(priority && { priority }),
        ...(dueDate !== undefined && { dueDate: dueDate ? new Date(dueDate) : null }),
      },
      include: {
        assignee: { select: { id: true, name: true, email: true } },
        project: { select: { id: true, name: true } },
      },
    });

    res.json({ message: 'Task updated', task });
  } catch (error) {
    next(error);
  }
};

/**
 * PATCH /api/tasks/:id/status
 * Change task status (only assignee or project admin)
 */
const updateTaskStatus = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    if (!['TODO', 'IN_PROGRESS', 'DONE'].includes(status)) {
      return res.status(400).json({ error: 'Status must be TODO, IN_PROGRESS, or DONE' });
    }

    const existing = await prisma.task.findUnique({ where: { id } });
    if (!existing) {
      return res.status(404).json({ error: 'Task not found' });
    }

    // Check if user is assignee or project admin
    const membership = await prisma.projectMember.findUnique({
      where: {
        projectId_userId: {
          projectId: existing.projectId,
          userId: req.user.id,
        },
      },
    });

    const isAssignee = existing.assigneeId === req.user.id;
    const isProjectAdmin = membership && membership.role === 'ADMIN';

    if (!isAssignee && !isProjectAdmin) {
      return res.status(403).json({ error: 'Only the assignee or a project admin can change task status' });
    }

    const task = await prisma.task.update({
      where: { id },
      data: { status },
      include: {
        assignee: { select: { id: true, name: true, email: true } },
        project: { select: { id: true, name: true } },
      },
    });

    res.json({ message: 'Task status updated', task });
  } catch (error) {
    next(error);
  }
};

/**
 * PATCH /api/tasks/:id/assign
 * Assign or reassign a task (project admin only)
 */
const assignTask = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { assigneeId } = req.body;

    const existing = await prisma.task.findUnique({ where: { id } });
    if (!existing) {
      return res.status(404).json({ error: 'Task not found' });
    }

    // Check requester is project admin
    const membership = await prisma.projectMember.findUnique({
      where: {
        projectId_userId: {
          projectId: existing.projectId,
          userId: req.user.id,
        },
      },
    });

    if (!membership || membership.role !== 'ADMIN') {
      return res.status(403).json({ error: 'Only project admins can assign tasks' });
    }

    // If assigning, verify assignee is a project member
    if (assigneeId) {
      const assigneeMembership = await prisma.projectMember.findUnique({
        where: {
          projectId_userId: {
            projectId: existing.projectId,
            userId: assigneeId,
          },
        },
      });
      if (!assigneeMembership) {
        return res.status(400).json({ error: 'Assignee must be a project member' });
      }
    }

    const task = await prisma.task.update({
      where: { id },
      data: { assigneeId: assigneeId || null },
      include: {
        assignee: { select: { id: true, name: true, email: true } },
        project: { select: { id: true, name: true } },
      },
    });

    res.json({ message: 'Task assigned', task });
  } catch (error) {
    next(error);
  }
};

/**
 * DELETE /api/tasks/:id
 * Delete a task (project admin only)
 */
const deleteTask = async (req, res, next) => {
  try {
    const { id } = req.params;

    const existing = await prisma.task.findUnique({ where: { id } });
    if (!existing) {
      return res.status(404).json({ error: 'Task not found' });
    }

    // Check requester is project admin
    const membership = await prisma.projectMember.findUnique({
      where: {
        projectId_userId: {
          projectId: existing.projectId,
          userId: req.user.id,
        },
      },
    });

    if (!membership || membership.role !== 'ADMIN') {
      return res.status(403).json({ error: 'Only project admins can delete tasks' });
    }

    await prisma.task.delete({ where: { id } });

    res.json({ message: 'Task deleted' });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getTasks,
  createTask,
  getTaskById,
  updateTask,
  updateTaskStatus,
  assignTask,
  deleteTask,
};
