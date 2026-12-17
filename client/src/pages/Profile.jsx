import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';
import DashboardLayout from '../layouts/DashboardLayout';
import Card from '../components/Card';
import Badge from '../components/Badge';
import Input from '../components/Input';
import Button from '../components/Button';

const Profile = () => {
  const { user, updateLocalUser } = useAuth();
  const [name, setName] = useState(user?.name || '');
  const [password, setPassword] = useState('');
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState({ type: '', message: '' });

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setFeedback({ type: '', message: '' });
    try {
      const payload = { name };
      if (password.trim()) {
        payload.password = password;
      }
      const res = await api.put('/auth/profile', payload);
      updateLocalUser(res.data.data);
      setPassword('');
      setFeedback({ type: 'success', message: 'Profile updated successfully.' });
    } catch (err) {
      setFeedback({
        type: 'error',
        message: err.response?.data?.message || 'Failed to update profile.'
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <DashboardLayout>
      <div className="space-y-6 max-w-2xl mx-auto">
        <div>
          <h1 className="text-3xl font-extrabold text-slate-100 tracking-tight">
            My Account
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Manage your Quizify profile details and credentials.
          </p>
        </div>

        <Card>
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-4">
                <div className="h-16 w-16 rounded-full bg-indigo-600/15 border border-indigo-500/30 flex items-center justify-center text-indigo-400 text-2xl font-bold">
                  {user?.name ? user.name[0].toUpperCase() : 'U'}
                </div>
                <div>
                  <h3 className="text-lg font-bold text-slate-100">{user?.name}</h3>
                  <p className="text-xs text-slate-400">{user?.email}</p>
                </div>
              </div>
              <Badge
                variant={
                  user?.role === 'admin'
                    ? 'danger'
                    : user?.role === 'host'
                    ? 'primary'
                    : 'success'
                }
                className="capitalize"
              >
                {user?.role}
              </Badge>
            </div>

            <div className="border-t border-slate-800 pt-5 space-y-3 text-sm">
              <div className="grid grid-cols-3 gap-4">
                <span className="text-xs font-bold text-slate-400 uppercase tracking-widest self-center">
                  Account ID
                </span>
                <span className="col-span-2 text-slate-300 font-mono text-xs select-all">
                  {user?._id}
                </span>
              </div>

              {user?.createdAt && (
                <div className="grid grid-cols-3 gap-4">
                  <span className="text-xs font-bold text-slate-400 uppercase tracking-widest self-center">
                    Joined
                  </span>
                  <span className="col-span-2 text-slate-300">
                    {new Date(user.createdAt).toLocaleDateString(undefined, {
                      year: 'numeric',
                      month: 'long',
                      day: 'numeric'
                    })}
                  </span>
                </div>
              )}
            </div>

            <form onSubmit={handleSave} className="border-t border-slate-800 pt-5 space-y-4">
              {feedback.message && (
                <div
                  className={`text-xs px-4 py-3 rounded-lg border ${
                    feedback.type === 'success'
                      ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400'
                      : 'bg-red-500/10 border-red-500/20 text-red-400'
                  }`}
                >
                  {feedback.message}
                </div>
              )}

              <Input
                label="Display Name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />

              <Input
                label="New Password (optional)"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Leave blank to keep current password"
              />

              <div className="flex justify-end">
                <Button type="submit" disabled={saving}>
                  {saving ? 'Saving...' : 'Save Changes'}
                </Button>
              </div>
            </form>
          </div>
        </Card>
      </div>
    </DashboardLayout>
  );
};

export default Profile;
