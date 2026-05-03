const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

/**
 * GET /api/dashboard
 * Returns summary stats for the logged-in user
 */
const getDashboard = async (req, res, next) => {
  try {
    const userId = req.user.id;

    // Get total projects user is a member of
    const totalProjects = await prisma.projectMember.count({
      where: { userId },
    });

    // Get task counts by status (for tasks assigned to user)
    const taskCounts = await prisma.task.groupBy({
      by: ['status'],
      where: { assigneeId: userId },
      _count: { status: true },
    });

    const taskStats = {
      todo: 0,
      inProgress: 0,
      done: 0,
    };

    taskCounts.forEach((tc) => {
      if (tc.status === 'TODO') taskStats.todo = tc._count.status;
      if (tc.status === 'IN_PROGRESS') taskStats.inProgress = tc._count.status;
      if (tc.status === 'DONE') taskStats.done = tc._count.status;
    });

    // Get overdue count
    const overdueCount = await prisma.task.count({
      where: {
        assigneeId: userId,
        dueDate: { lt: new Date() },
        status: { not: 'DONE' },
      },
    });

    // Get recent tasks (last 10)
    const recentTasks = await prisma.task.findMany({
      where: { assigneeId: userId },
      include: {
        project: { select: { id: true, name: true } },
        assignee: { select: { id: true, name: true, email: true } },
      },
      orderBy: { updatedAt: 'desc' },
      take: 10,
    });

    res.json({
      totalProjects,
      taskStats,
      overdueCount,
      recentTasks,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/dashboard/tasks
 * All assigned tasks for the current user, sorted by dueDate
 */
const getDashboardTasks = async (req, res, next) => {
  try {
    const tasks = await prisma.task.findMany({
      where: { assigneeId: req.user.id },
      include: {
        project: { select: { id: true, name: true } },
        assignee: { select: { id: true, name: true, email: true } },
      },
      orderBy: [{ dueDate: 'asc' }, { createdAt: 'desc' }],
      take: 10,
    });

    res.json({ tasks });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/dashboard/projects
 * Projects with task completion percentage
 */
const getDashboardProjects = async (req, res, next) => {
  try {
    const projects = await prisma.project.findMany({
      where: {
        members: { some: { userId: req.user.id } },
      },
      include: {
        owner: { select: { id: true, name: true } },
        _count: { select: { tasks: true, members: true } },
        tasks: { select: { status: true } },
      },
      orderBy: { createdAt: 'desc' },
    });

    const projectsWithCompletion = projects.map((p) => {
      const total = p.tasks.length;
      const done = p.tasks.filter((t) => t.status === 'DONE').length;
      const completionPercent = total > 0 ? Math.round((done / total) * 100) : 0;
      const { tasks, ...rest } = p;
      return { ...rest, completionPercent };
    });

    res.json({ projects: projectsWithCompletion });
  } catch (error) {
    next(error);
  }
};

module.exports = { getDashboard, getDashboardTasks, getDashboardProjects };
