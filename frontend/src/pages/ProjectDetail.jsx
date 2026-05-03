import { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import api from '../api/axios';
import toast from 'react-hot-toast';
import {
  HiOutlinePlus,
  HiOutlineTrash,
  HiOutlineFilter,
  HiOutlineUsers,
  HiOutlineArrowLeft,
  HiOutlineX,
  HiOutlinePencil,
  HiOutlineUserAdd,
  HiOutlineCheckCircle,
  HiOutlineClock,
  HiOutlineClipboardList,
} from 'react-icons/hi';

const ProjectDetail = () => {
  const { id } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();

  const [project, setProject] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('tasks');
  
  // Task filters
  const [statusFilter, setStatusFilter] = useState('');
  const [priorityFilter, setPriorityFilter] = useState('');
  
  // Modals
  const [showTaskModal, setShowTaskModal] = useState(false);
  const [showMemberModal, setShowMemberModal] = useState(false);
  
  // Task form
  const [taskForm, setTaskForm] = useState({ title: '', description: '', priority: 'MEDIUM', dueDate: '', assigneeId: '' });
  const [submitting, setSubmitting] = useState(false);
  
  // Member form
  const [allUsers, setAllUsers] = useState([]);
  const [selectedUserId, setSelectedUserId] = useState('');
  const [memberRole, setMemberRole] = useState('MEMBER');
  
  // Edit task
  const [editingTask, setEditingTask] = useState(null);

  const isProjectAdmin = project?.members?.some(
    (m) => m.userId === user.id && m.role === 'ADMIN'
  );

  useEffect(() => {
    fetchProject();
  }, [id]);

  const fetchProject = async () => {
    try {
      setLoading(true);
      const { data } = await api.get(`/projects/${id}`);
      setProject(data.project);
    } catch (error) {
      toast.error('Failed to load project');
      navigate('/projects');
    } finally {
      setLoading(false);
    }
  };

  const fetchUsers = async () => {
    try {
      const { data } = await api.get('/users');
      // Filter out users already in the project
      const memberIds = project.members.map((m) => m.userId);
      setAllUsers(data.users.filter((u) => !memberIds.includes(u.id)));
    } catch (error) {
      toast.error('Failed to load users');
    }
  };

  // Task CRUD
  const handleCreateTask = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const payload = {
        ...taskForm,
        assigneeId: taskForm.assigneeId || undefined,
        dueDate: taskForm.dueDate || undefined,
      };
      await api.post(`/projects/${id}/tasks`, payload);
      toast.success('Task created!');
      setShowTaskModal(false);
      setTaskForm({ title: '', description: '', priority: 'MEDIUM', dueDate: '', assigneeId: '' });
      fetchProject();
    } catch (error) {
      toast.error(error.response?.data?.error || 'Failed to create task');
    } finally {
      setSubmitting(false);
    }
  };

  const handleStatusChange = async (taskId, newStatus) => {
    try {
      await api.patch(`/tasks/${taskId}/status`, { status: newStatus });
      toast.success('Status updated');
      fetchProject();
    } catch (error) {
      toast.error(error.response?.data?.error || 'Failed to update status');
    }
  };

  const handleAssign = async (taskId, assigneeId) => {
    try {
      await api.patch(`/tasks/${taskId}/assign`, { assigneeId: assigneeId || null });
      toast.success('Task assigned');
      fetchProject();
    } catch (error) {
      toast.error(error.response?.data?.error || 'Failed to assign task');
    }
  };

  const handleDeleteTask = async (taskId) => {
    if (!confirm('Delete this task?')) return;
    try {
      await api.delete(`/tasks/${taskId}`);
      toast.success('Task deleted');
      fetchProject();
    } catch (error) {
      toast.error(error.response?.data?.error || 'Failed to delete task');
    }
  };

  // Member management
  const handleAddMember = async (e) => {
    e.preventDefault();
    if (!selectedUserId) return;
    setSubmitting(true);
    try {
      await api.post(`/projects/${id}/members`, { userId: selectedUserId, role: memberRole });
      toast.success('Member added!');
      setShowMemberModal(false);
      setSelectedUserId('');
      fetchProject();
    } catch (error) {
      toast.error(error.response?.data?.error || 'Failed to add member');
    } finally {
      setSubmitting(false);
    }
  };

  const handleRemoveMember = async (userId, userName) => {
    if (!confirm(`Remove ${userName} from this project?`)) return;
    try {
      await api.delete(`/projects/${id}/members/${userId}`);
      toast.success('Member removed');
      fetchProject();
    } catch (error) {
      toast.error(error.response?.data?.error || 'Failed to remove member');
    }
  };

  const handleChangeMemberRole = async (userId, newRole) => {
    try {
      await api.patch(`/projects/${id}/members/${userId}`, { role: newRole });
      toast.success('Role updated');
      fetchProject();
    } catch (error) {
      toast.error(error.response?.data?.error || 'Failed to update role');
    }
  };

  // Helpers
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

  const formatDate = (dateStr) => {
    if (!dateStr) return '—';
    return new Date(dateStr).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  };

  const isOverdue = (dueDate, status) => {
    if (!dueDate || status === 'DONE') return false;
    return new Date(dueDate) < new Date();
  };

  // Filter tasks
  const filteredTasks = project?.tasks?.filter((task) => {
    if (statusFilter && task.status !== statusFilter) return false;
    if (priorityFilter && task.priority !== priorityFilter) return false;
    return true;
  }) || [];

  // Task stats
  const taskStats = {
    todo: project?.tasks?.filter((t) => t.status === 'TODO').length || 0,
    inProgress: project?.tasks?.filter((t) => t.status === 'IN_PROGRESS').length || 0,
    done: project?.tasks?.filter((t) => t.status === 'DONE').length || 0,
  };

  if (loading) {
    return (
      <div className="page-container">
        <div className="loading-screen">
          <div className="loading-spinner"></div>
          <p>Loading project...</p>
        </div>
      </div>
    );
  }

  if (!project) return null;

  return (
    <div className="page-container">
      {/* Header */}
      <div className="page-header">
        <div>
          <button className="btn btn-ghost btn-sm" onClick={() => navigate('/projects')}>
            <HiOutlineArrowLeft /> Back to Projects
          </button>
          <h1 className="page-title">{project.name}</h1>
          <p className="page-subtitle">{project.description || 'No description'}</p>
        </div>
      </div>

      {/* Quick Stats */}
      <div className="mini-stats">
        <div className="mini-stat">
          <HiOutlineClipboardList />
          <span>{taskStats.todo} To Do</span>
        </div>
        <div className="mini-stat">
          <HiOutlineClock />
          <span>{taskStats.inProgress} In Progress</span>
        </div>
        <div className="mini-stat">
          <HiOutlineCheckCircle />
          <span>{taskStats.done} Done</span>
        </div>
        <div className="mini-stat">
          <HiOutlineUsers />
          <span>{project.members.length} Members</span>
        </div>
        <div className="progress-bar-container" style={{ flex: 1, minWidth: '120px' }}>
          <div className="progress-bar">
            <div className="progress-bar-fill" style={{ width: `${project.completionPercent}%` }}></div>
          </div>
          <span className="progress-text">{project.completionPercent}%</span>
        </div>
      </div>

      {/* Tabs */}
      <div className="tabs">
        <button
          className={`tab ${activeTab === 'tasks' ? 'active' : ''}`}
          onClick={() => setActiveTab('tasks')}
        >
          <HiOutlineClipboardList /> Tasks ({project.tasks.length})
        </button>
        <button
          className={`tab ${activeTab === 'members' ? 'active' : ''}`}
          onClick={() => setActiveTab('members')}
        >
          <HiOutlineUsers /> Members ({project.members.length})
        </button>
      </div>

      {/* Tasks Tab */}
      {activeTab === 'tasks' && (
        <div className="section">
          <div className="section-header">
            <div className="filters">
              <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="filter-select">
                <option value="">All Statuses</option>
                <option value="TODO">To Do</option>
                <option value="IN_PROGRESS">In Progress</option>
                <option value="DONE">Done</option>
              </select>
              <select value={priorityFilter} onChange={(e) => setPriorityFilter(e.target.value)} className="filter-select">
                <option value="">All Priorities</option>
                <option value="HIGH">High</option>
                <option value="MEDIUM">Medium</option>
                <option value="LOW">Low</option>
              </select>
            </div>
            <button className="btn btn-primary btn-sm" onClick={() => setShowTaskModal(true)}>
              <HiOutlinePlus /> Add Task
            </button>
          </div>

          {filteredTasks.length > 0 ? (
            <div className="task-list">
              {filteredTasks.map((task) => (
                <div key={task.id} className={`task-card ${isOverdue(task.dueDate, task.status) ? 'task-overdue' : ''}`}>
                  <div className="task-card-main">
                    <div className="task-card-left">
                      <h4 className="task-title">{task.title}</h4>
                      {task.description && <p className="task-desc">{task.description}</p>}
                      <div className="task-meta">
                        <span className={`badge ${getPriorityClass(task.priority)}`}>{task.priority}</span>
                        <span className={`badge ${getStatusClass(task.status)}`}>{getStatusLabel(task.status)}</span>
                        {task.dueDate && (
                          <span className={`task-due ${isOverdue(task.dueDate, task.status) ? 'text-danger' : ''}`}>
                            📅 {formatDate(task.dueDate)}
                            {isOverdue(task.dueDate, task.status) && ' (Overdue)'}
                          </span>
                        )}
                        {task.assignee && (
                          <span className="task-assignee">
                            👤 {task.assignee.name}
                          </span>
                        )}
                      </div>
                    </div>
                    <div className="task-card-actions">
                      <select
                        value={task.status}
                        onChange={(e) => handleStatusChange(task.id, e.target.value)}
                        className="status-select"
                      >
                        <option value="TODO">To Do</option>
                        <option value="IN_PROGRESS">In Progress</option>
                        <option value="DONE">Done</option>
                      </select>
                      {isProjectAdmin && (
                        <>
                          <select
                            value={task.assigneeId || ''}
                            onChange={(e) => handleAssign(task.id, e.target.value)}
                            className="assign-select"
                          >
                            <option value="">Unassigned</option>
                            {project.members.map((m) => (
                              <option key={m.user.id} value={m.user.id}>{m.user.name}</option>
                            ))}
                          </select>
                          <button
                            className="btn-icon btn-danger-ghost"
                            onClick={() => handleDeleteTask(task.id)}
                            title="Delete task"
                          >
                            <HiOutlineTrash />
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="empty-state">
              <HiOutlineClipboardList className="empty-icon" />
              <h3>No tasks found</h3>
              <p>{statusFilter || priorityFilter ? 'Try changing your filters.' : 'Create the first task for this project.'}</p>
              <button className="btn btn-primary" onClick={() => setShowTaskModal(true)}>
                <HiOutlinePlus /> Add Task
              </button>
            </div>
          )}
        </div>
      )}

      {/* Members Tab */}
      {activeTab === 'members' && (
        <div className="section">
          <div className="section-header">
            <h3>Team Members</h3>
            {isProjectAdmin && (
              <button className="btn btn-primary btn-sm" onClick={() => { setShowMemberModal(true); fetchUsers(); }}>
                <HiOutlineUserAdd /> Add Member
              </button>
            )}
          </div>
          <div className="member-list">
            {project.members.map((member) => (
              <div key={member.id} className="member-card">
                <div className="member-avatar">
                  {member.user.name.charAt(0).toUpperCase()}
                </div>
                <div className="member-info">
                  <span className="member-name">
                    {member.user.name}
                    {member.userId === project.ownerId && <span className="owner-badge">Owner</span>}
                  </span>
                  <span className="member-email">{member.user.email}</span>
                </div>
                <div className="member-actions">
                  {isProjectAdmin && member.userId !== project.ownerId ? (
                    <>
                      <select
                        value={member.role}
                        onChange={(e) => handleChangeMemberRole(member.userId, e.target.value)}
                        className="role-select"
                      >
                        <option value="ADMIN">Admin</option>
                        <option value="MEMBER">Member</option>
                      </select>
                      <button
                        className="btn-icon btn-danger-ghost"
                        onClick={() => handleRemoveMember(member.userId, member.user.name)}
                        title="Remove member"
                      >
                        <HiOutlineTrash />
                      </button>
                    </>
                  ) : (
                    <span className={`badge ${member.role === 'ADMIN' ? 'badge-admin' : 'badge-member'}`}>
                      {member.role}
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Create Task Modal */}
      {showTaskModal && (
        <div className="modal-overlay" onClick={() => setShowTaskModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2>Create New Task</h2>
              <button className="btn-icon" onClick={() => setShowTaskModal(false)}><HiOutlineX /></button>
            </div>
            <form onSubmit={handleCreateTask}>
              <div className="modal-body">
                <div className="form-group">
                  <label htmlFor="taskTitle">Title *</label>
                  <input
                    id="taskTitle"
                    type="text"
                    value={taskForm.title}
                    onChange={(e) => setTaskForm({ ...taskForm, title: e.target.value })}
                    placeholder="e.g., Design homepage wireframe"
                    required
                    autoFocus
                  />
                </div>
                <div className="form-group">
                  <label htmlFor="taskDesc">Description</label>
                  <textarea
                    id="taskDesc"
                    value={taskForm.description}
                    onChange={(e) => setTaskForm({ ...taskForm, description: e.target.value })}
                    placeholder="Task details..."
                    rows={3}
                  />
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label htmlFor="taskPriority">Priority</label>
                    <select
                      id="taskPriority"
                      value={taskForm.priority}
                      onChange={(e) => setTaskForm({ ...taskForm, priority: e.target.value })}
                    >
                      <option value="LOW">Low</option>
                      <option value="MEDIUM">Medium</option>
                      <option value="HIGH">High</option>
                    </select>
                  </div>
                  <div className="form-group">
                    <label htmlFor="taskDue">Due Date</label>
                    <input
                      id="taskDue"
                      type="date"
                      value={taskForm.dueDate}
                      onChange={(e) => setTaskForm({ ...taskForm, dueDate: e.target.value })}
                    />
                  </div>
                </div>
                <div className="form-group">
                  <label htmlFor="taskAssignee">Assign To</label>
                  <select
                    id="taskAssignee"
                    value={taskForm.assigneeId}
                    onChange={(e) => setTaskForm({ ...taskForm, assigneeId: e.target.value })}
                  >
                    <option value="">Unassigned</option>
                    {project.members.map((m) => (
                      <option key={m.user.id} value={m.user.id}>{m.user.name}</option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-ghost" onClick={() => setShowTaskModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={submitting}>
                  {submitting ? 'Creating...' : 'Create Task'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add Member Modal */}
      {showMemberModal && (
        <div className="modal-overlay" onClick={() => setShowMemberModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2>Add Team Member</h2>
              <button className="btn-icon" onClick={() => setShowMemberModal(false)}><HiOutlineX /></button>
            </div>
            <form onSubmit={handleAddMember}>
              <div className="modal-body">
                <div className="form-group">
                  <label htmlFor="memberSelect">Select User</label>
                  <select
                    id="memberSelect"
                    value={selectedUserId}
                    onChange={(e) => setSelectedUserId(e.target.value)}
                    required
                  >
                    <option value="">Choose a user...</option>
                    {allUsers.map((u) => (
                      <option key={u.id} value={u.id}>{u.name} ({u.email})</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label htmlFor="memberRole">Role</label>
                  <select
                    id="memberRole"
                    value={memberRole}
                    onChange={(e) => setMemberRole(e.target.value)}
                  >
                    <option value="MEMBER">Member</option>
                    <option value="ADMIN">Admin</option>
                  </select>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-ghost" onClick={() => setShowMemberModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={submitting || !selectedUserId}>
                  {submitting ? 'Adding...' : 'Add Member'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default ProjectDetail;
