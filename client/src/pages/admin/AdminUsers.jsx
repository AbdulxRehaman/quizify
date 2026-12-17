import React, { useEffect, useState } from 'react';
import { Trash2, ShieldAlert } from 'lucide-react';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import DashboardLayout from '../../layouts/DashboardLayout';
import Card from '../../components/Card';
import SearchBar from '../../components/SearchBar';
import Badge from '../../components/Badge';
import Button from '../../components/Button';
import Loader from '../../components/Loader';
import ConfirmDialog from '../../components/ConfirmDialog';

const AdminUsers = () => {
  const { user: currentUser } = useAuth();
  const [users, setUsers] = useState([]);
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [deleteTarget, setDeleteTarget] = useState(null);

  const loadUsers = async () => {
    setLoading(true);
    try {
      const res = await api.get('/admin/users', {
        params: { search, role: roleFilter }
      });
      setUsers(res.data.data || []);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load users.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const timer = setTimeout(loadUsers, 200);
    return () => clearTimeout(timer);
  }, [search, roleFilter]);

  const handleUpdateUser = async (userId, updates) => {
    setError('');
    try {
      const res = await api.patch(`/admin/users/${userId}`, updates);
      setUsers((prev) =>
        prev.map((u) => (u._id === userId ? res.data.data : u))
      );
    } catch (err) {
      setError(err.response?.data?.message || 'Update failed.');
    }
  };

  const handleDeleteUser = async () => {
    if (!deleteTarget) return;
    setError('');
    try {
      await api.delete(`/admin/users/${deleteTarget._id}`);
      setUsers((prev) => prev.filter((u) => u._id !== deleteTarget._id));
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to delete user.');
    } finally {
      setDeleteTarget(null);
    }
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-extrabold text-slate-100 tracking-tight">
            User & Role Management
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Manage Students, Hosts, and Administrators across Quizify.
          </p>
        </div>

        {error && (
          <div className="bg-red-500/10 border border-red-500/20 text-red-400 text-xs px-4 py-3 rounded-lg flex items-center space-x-2">
            <ShieldAlert size={15} />
            <span>{error}</span>
          </div>
        )}

        <div className="flex flex-col sm:flex-row gap-3 items-center justify-between">
          <div className="w-full sm:w-80">
            <SearchBar
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by name or email..."
            />
          </div>
          <div className="flex space-x-2">
            {['all', 'student', 'host', 'admin'].map((r) => (
              <button
                key={r}
                onClick={() => setRoleFilter(r)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-semibold capitalize ${
                  roleFilter === r
                    ? 'bg-indigo-600 text-white'
                    : 'bg-slate-800 text-slate-400 hover:text-slate-200'
                }`}
              >
                {r}
              </button>
            ))}
          </div>
        </div>

        {loading ? (
          <div className="flex justify-center py-16">
            <Loader />
          </div>
        ) : (
          <Card noPadding>
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-slate-800">
                <thead className="bg-slate-900/60">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-bold text-slate-400 uppercase">
                      User
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-bold text-slate-400 uppercase">
                      Role
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-bold text-slate-400 uppercase">
                      Status
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-bold text-slate-400 uppercase">
                      Joined
                    </th>
                    <th className="px-6 py-3 text-right text-xs font-bold text-slate-400 uppercase">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/80">
                  {users.map((u) => {
                    const isSelf = u._id === currentUser?._id;
                    return (
                      <tr key={u._id} className="hover:bg-slate-800/30">
                        <td className="px-6 py-4">
                          <div className="text-sm font-bold text-slate-100">
                            {u.name} {isSelf && <Badge variant="primary">You</Badge>}
                          </div>
                          <div className="text-xs text-slate-400">{u.email}</div>
                        </td>
                        <td className="px-6 py-4">
                          <select
                            value={u.role}
                            disabled={isSelf}
                            onChange={(e) =>
                              handleUpdateUser(u._id, { role: e.target.value })
                            }
                            className="bg-slate-800 border border-slate-700 text-slate-200 rounded-lg px-2.5 py-1.5 text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500 disabled:opacity-50"
                          >
                            <option value="student">Student</option>
                            <option value="host">Host</option>
                            <option value="admin">Admin</option>
                          </select>
                        </td>
                        <td className="px-6 py-4">
                          <Badge
                            variant={u.isActive !== false ? 'success' : 'danger'}
                          >
                            {u.isActive !== false ? 'Active' : 'Suspended'}
                          </Badge>
                        </td>
                        <td className="px-6 py-4 text-xs text-slate-400">
                          {new Date(u.createdAt).toLocaleDateString()}
                        </td>
                        <td className="px-6 py-4 text-right space-x-2 whitespace-nowrap">
                          {!isSelf && (
                            <>
                              <Button
                                size="sm"
                                variant={u.isActive !== false ? 'outline' : 'success'}
                                onClick={() =>
                                  handleUpdateUser(u._id, {
                                    isActive: u.isActive === false
                                  })
                                }
                              >
                                {u.isActive !== false ? 'Suspend' : 'Activate'}
                              </Button>
                              <Button
                                size="sm"
                                variant="danger"
                                onClick={() => setDeleteTarget(u)}
                              >
                                <Trash2 size={13} />
                              </Button>
                            </>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                  {users.length === 0 && (
                    <tr>
                      <td
                        colSpan={5}
                        className="px-6 py-8 text-center text-sm text-slate-500"
                      >
                        No users match your filter.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </Card>
        )}
      </div>

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        title="Delete User Account?"
        message={`Delete ${deleteTarget?.name} (${deleteTarget?.email}) permanently?`}
        confirmText="Delete User"
        onConfirm={handleDeleteUser}
        onCancel={() => setDeleteTarget(null)}
      />
    </DashboardLayout>
  );
};

export default AdminUsers;
