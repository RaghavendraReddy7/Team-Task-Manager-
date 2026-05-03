import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import api from '../api/axios';
import toast from 'react-hot-toast';
import {
  HiOutlineFolder,
  HiOutlineClipboardList,
  HiOutlineClock,
  HiOutlineCheckCircle,
  HiOutlineExclamation,
  HiOutlineRefresh,
} from 'react-icons/hi';

const Dashboard = () => {
  const { user } = useAuth();
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchDashboard();
  }, []);

  const fetchDashboard = async () => {
    try {
      setLoading(true);
      const { data } = await api.get('/dashboard');
      setStats(data);
    } catch (error) {
      toast.error('Failed to load dashboard');
    } finally {
      setLoading(false);
    }
  };

  const formatDate = (dateStr) => {
    if (!dateStr) return '—';
    const date = new Date(dateStr);
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  };

  const isOverdue = (dueDate, status) => {
    if (!dueDate || status === 'DONE') return false;
    return new Date(dueDate) < new Date();
  };

  const getStatusClass = (status) => {
    switch (status) {
      case 'TODO': return 'status-todo';
      case 'IN_PROGRESS': return 'status-progress';
      case 'DONE': return 'status-done';
      default: return '';
    }
  };

  const getStatusLabel = (status) => {
    switch (status) {
      case 'TODO': return 'To Do';
      case 'IN_PROGRESS': return 'In Progress';
      case 'DONE': return 'Done';
      default: return status;
    }
  };

  const getPriorityClass = (priority) => {
    switch (priority) {
      case 'HIGH': return 'priority-high';
      case 'MEDIUM': return 'priority-medium';
      case 'LOW': return 'priority-low';
      default: return '';
    }
  };

  if (loading) {
    return (
      <div className="page-container">
        <div className="loading-screen">
          <div className="loading-spinner"></div>
          <p>Loading dashboard...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="page-container">
      <div className="page-header">
        <div>
          <h1 className="page-title">Dashboard</h1>
          <p className="page-subtitle">Welcome back, {user?.name}! Here's your overview.</p>
        </div>
        <button className="btn btn-ghost" onClick={fetchDashboard}>
          <HiOutlineRefresh /> Refresh
        </button>
      </div>

      {/* Stats Cards */}
      <div className="stats-grid">
        <div className="stat-card stat-blue">
          <div className="stat-icon"><HiOutlineFolder /></div>
          <div className="stat-content">
            <span className="stat-value">{stats?.totalProjects || 0}</span>
            <span className="stat-label">Projects</span>
          </div>
        </div>
        <div className="stat-card stat-gray">
          <div className="stat-icon"><HiOutlineClipboardList /></div>
          <div className="stat-content">
            <span className="stat-value">{stats?.taskStats?.todo || 0}</span>
            <span className="stat-label">To Do</span>
          </div>
        </div>
        <div className="stat-card stat-amber">
          <div className="stat-icon"><HiOutlineClock /></div>
          <div className="stat-content">
            <span className="stat-value">{stats?.taskStats?.inProgress || 0}</span>
            <span className="stat-label">In Progress</span>
          </div>
        </div>
        <div className="stat-card stat-green">
          <div className="stat-icon"><HiOutlineCheckCircle /></div>
          <div className="stat-content">
            <span className="stat-value">{stats?.taskStats?.done || 0}</span>
            <span className="stat-label">Completed</span>
          </div>
        </div>
      </div>

      {/* Overdue Alert */}
      {stats?.overdueCount > 0 && (
        <div className="alert alert-danger">
          <HiOutlineExclamation className="alert-icon" />
          <div>
            <strong>{stats.overdueCount} overdue task{stats.overdueCount > 1 ? 's' : ''}</strong>
            <p>You have tasks past their due date that need attention.</p>
          </div>
        </div>
      )}

      {/* Recent Tasks */}
      <div className="section">
        <div className="section-header">
          <h2>Recent Tasks</h2>
        </div>
        {stats?.recentTasks?.length > 0 ? (
          <div className="table-container">
            <table className="table">
              <thead>
                <tr>
                  <th>Title</th>
                  <th>Project</th>
                  <th>Priority</th>
                  <th>Status</th>
                  <th>Due Date</th>
                </tr>
              </thead>
              <tbody>
                {stats.recentTasks.map((task) => (
                  <tr key={task.id} className={isOverdue(task.dueDate, task.status) ? 'row-overdue' : ''}>
                    <td>
                      <Link to={`/projects/${task.projectId}`} className="task-title-link">
                        {task.title}
                      </Link>
                    </td>
                    <td>
                      <Link to={`/projects/${task.project?.id}`} className="project-link">
                        {task.project?.name}
                      </Link>
                    </td>
                    <td>
                      <span className={`badge ${getPriorityClass(task.priority)}`}>
                        {task.priority}
                      </span>
                    </td>
                    <td>
                      <span className={`badge ${getStatusClass(task.status)}`}>
                        {getStatusLabel(task.status)}
                      </span>
                    </td>
                    <td className={isOverdue(task.dueDate, task.status) ? 'text-danger' : ''}>
                      {formatDate(task.dueDate)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="empty-state">
            <HiOutlineClipboardList className="empty-icon" />
            <h3>No tasks yet</h3>
            <p>Tasks assigned to you will appear here.</p>
            <Link to="/projects" className="btn btn-primary">Browse Projects</Link>
          </div>
        )}
      </div>
    </div>
  );
};

export default Dashboard;
