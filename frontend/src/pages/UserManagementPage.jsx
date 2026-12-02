import { useCallback, useEffect, useState } from 'react';
import { Plus, Search, Shield, Trash2, UserCheck, UserX, X } from 'lucide-react';
import { usersApi } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

export default function UserManagementPage() {
  const { user: currentUser } = useAuth();
  const toast = useToast();

  const [users, setUsers] = useState([]);
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('all');
  const [loading, setLoading] = useState(true);

  const [showModal, setShowModal] = useState(false);
  const [creating, setCreating] = useState(false);
  const [newUser, setNewUser] = useState({
    name: '',
    email: '',
    password: '',
    role: 'sales',
    phone: '',
    department: 'Sales',
  });

  const loadUsers = useCallback(async () => {
    setLoading(true);
    try {
      const res = await usersApi.getAll({ search, role: roleFilter });
      setUsers(res.users || []);
    } catch (err) {
      toast.error(err.message || 'Failed to load users.');
    } finally {
      setLoading(false);
    }
  }, [search, roleFilter, toast]);

  useEffect(() => {
    const timer = setTimeout(loadUsers, 200);
    return () => clearTimeout(timer);
  }, [loadUsers]);

  const handleCreateUser = async (e) => {
    e.preventDefault();
    if (!newUser.name.trim() || !newUser.email.trim() || newUser.password.length < 6) {
      toast.error('Name, valid email, and password (min 6 chars) are required.');
      return;
    }
    setCreating(true);
    try {
      await usersApi.create(newUser);
      toast.success('Team member added successfully.');
      setShowModal(false);
      setNewUser({
        name: '',
        email: '',
        password: '',
        role: 'sales',
        phone: '',
        department: 'Sales',
      });
      loadUsers();
    } catch (err) {
      toast.error(err.message || 'Failed to create user.');
    } finally {
      setCreating(false);
    }
  };

  const handleRoleChange = async (targetUser, role) => {
    try {
      await usersApi.update(targetUser._id, { role });
      toast.success(`Updated ${targetUser.name}'s role to ${role}.`);
      loadUsers();
    } catch (err) {
      toast.error(err.message || 'Could not update role.');
    }
  };

  const handleToggleActive = async (targetUser) => {
    try {
      await usersApi.update(targetUser._id, { isActive: !targetUser.isActive });
      toast.success(
        `${targetUser.name} ${targetUser.isActive ? 'deactivated' : 'reactivated'}.`
      );
      loadUsers();
    } catch (err) {
      toast.error(err.message || 'Could not update user status.');
    }
  };

  const handleDeleteUser = async (targetUser) => {
    if (!window.confirm(`Delete user "${targetUser.name}"? Their leads will become unassigned.`)) {
      return;
    }
    try {
      await usersApi.remove(targetUser._id);
      toast.success('User deleted successfully.');
      loadUsers();
    } catch (err) {
      toast.error(err.message || 'Failed to delete user.');
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h2>User Management</h2>
          <p className="page-subtitle">
            Admin control panel to manage sales team accounts, roles, and access status
          </p>
        </div>
        <button type="button" className="btn btn-primary" onClick={() => setShowModal(true)}>
          <Plus size={16} />
          <span>Add Team Member</span>
        </button>
      </div>

      <div className="card">
        <div className="card-body" style={{ paddingBottom: 12 }}>
          <div className="toolbar" style={{ marginBottom: 0 }}>
            <div className="search-box">
              <Search size={15} />
              <input
                type="text"
                className="form-control"
                placeholder="Search by name, email, or department..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>

            <select
              className="form-control filter-select"
              aria-label="Filter by role"
              value={roleFilter}
              onChange={(e) => setRoleFilter(e.target.value)}
            >
              <option value="all">All Roles</option>
              <option value="admin">Administrators</option>
              <option value="sales">Sales Team</option>
            </select>
          </div>
        </div>

        {loading ? (
          <div className="loading-state">
            <div className="spinner" />
            <p>Loading team members...</p>
          </div>
        ) : users.length === 0 ? (
          <div className="empty-state">No users found matching your criteria.</div>
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Department</th>
                  <th>Role</th>
                  <th>Status</th>
                  <th>Assigned Leads</th>
                  <th>Converted</th>
                  <th style={{ textAlign: 'right' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {users.map((u) => {
                  const isSelf = u._id === currentUser?._id;
                  return (
                    <tr key={u._id}>
                      <td>
                        <div style={{ fontWeight: 600 }}>
                          {u.name} {isSelf && <span className="table-sub">(You)</span>}
                        </div>
                        <div className="table-sub">{u.email}</div>
                      </td>
                      <td>{u.department || 'Sales'}</td>
                      <td>
                        <select
                          className="form-control"
                          style={{ padding: '4px 8px', fontSize: 12, width: 110 }}
                          disabled={isSelf}
                          value={u.role}
                          onChange={(e) => handleRoleChange(u, e.target.value)}
                          aria-label={`Role for ${u.name}`}
                        >
                          <option value="sales">Sales</option>
                          <option value="admin">Admin</option>
                        </select>
                      </td>
                      <td>
                        <span className={`badge ${u.isActive ? 'badge-active' : 'badge-inactive'}`}>
                          {u.isActive ? 'Active' : 'Inactive'}
                        </span>
                      </td>
                      <td>{u.assignedCount ?? 0}</td>
                      <td>{u.convertedCount ?? 0}</td>
                      <td style={{ textAlign: 'right', whiteSpace: 'nowrap' }}>
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          style={{ marginRight: 6 }}
                          disabled={isSelf}
                          onClick={() => handleToggleActive(u)}
                          title={u.isActive ? 'Deactivate user' : 'Activate user'}
                        >
                          {u.isActive ? <UserX size={14} /> : <UserCheck size={14} />}
                          <span>{u.isActive ? 'Deactivate' : 'Activate'}</span>
                        </button>
                        <button
                          type="button"
                          className="btn btn-danger btn-sm"
                          disabled={isSelf}
                          onClick={() => handleDeleteUser(u)}
                          aria-label={`Delete ${u.name}`}
                        >
                          <Trash2 size={14} />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {showModal && (
        <div className="modal-overlay" role="dialog" aria-modal="true" aria-label="Add Team Member">
          <div className="modal-card">
            <div className="card-header">
              <h3 className="card-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <Shield size={16} color="var(--primary)" />
                Create Team Member
              </h3>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => setShowModal(false)}
                aria-label="Close modal"
              >
                <X size={16} />
              </button>
            </div>
            <form onSubmit={handleCreateUser} className="card-body">
              <div className="form-grid">
                <div className="form-group full-width">
                  <label className="form-label">Full Name *</label>
                  <input
                    className="form-control"
                    value={newUser.name}
                    onChange={(e) => setNewUser((p) => ({ ...p, name: e.target.value }))}
                    required
                  />
                </div>
                <div className="form-group full-width">
                  <label className="form-label">Email *</label>
                  <input
                    type="email"
                    className="form-control"
                    value={newUser.email}
                    onChange={(e) => setNewUser((p) => ({ ...p, email: e.target.value }))}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Password *</label>
                  <input
                    type="password"
                    className="form-control"
                    placeholder="Min 6 characters"
                    value={newUser.password}
                    onChange={(e) => setNewUser((p) => ({ ...p, password: e.target.value }))}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Role</label>
                  <select
                    className="form-control"
                    value={newUser.role}
                    onChange={(e) => setNewUser((p) => ({ ...p, role: e.target.value }))}
                  >
                    <option value="sales">Sales Team</option>
                    <option value="admin">Admin</option>
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Phone</label>
                  <input
                    className="form-control"
                    value={newUser.phone}
                    onChange={(e) => setNewUser((p) => ({ ...p, phone: e.target.value }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Department</label>
                  <input
                    className="form-control"
                    value={newUser.department}
                    onChange={(e) => setNewUser((p) => ({ ...p, department: e.target.value }))}
                  />
                </div>
              </div>
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 18 }}>
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => setShowModal(false)}
                >
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" disabled={creating}>
                  {creating ? 'Creating...' : 'Create User'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
