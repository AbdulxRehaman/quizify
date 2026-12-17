import React, { useEffect, useState } from 'react';
import { Trash2 } from 'lucide-react';
import api from '../../services/api';
import DashboardLayout from '../../layouts/DashboardLayout';
import Card from '../../components/Card';
import Badge from '../../components/Badge';
import Button from '../../components/Button';
import Loader from '../../components/Loader';
import ConfirmDialog from '../../components/ConfirmDialog';

const AdminQuizzes = () => {
  const [quizzes, setQuizzes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [deleteTarget, setDeleteTarget] = useState(null);

  const loadQuizzes = async () => {
    setLoading(true);
    try {
      const res = await api.get('/admin/quizzes');
      setQuizzes(res.data.data || []);
    } catch (err) {
      console.error('Failed to load quizzes:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadQuizzes();
  }, []);

  const toggleStatus = async (quiz) => {
    const nextStatus = quiz.status === 'published' ? 'draft' : 'published';
    try {
      const res = await api.put(`/quizzes/${quiz._id}`, { status: nextStatus });
      setQuizzes((prev) =>
        prev.map((q) =>
          q._id === quiz._id ? { ...q, status: res.data.data.status } : q
        )
      );
    } catch (err) {
      console.error('Failed to toggle quiz status:', err);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await api.delete(`/quizzes/${deleteTarget._id}`);
      setQuizzes((prev) => prev.filter((q) => q._id !== deleteTarget._id));
    } catch (err) {
      console.error('Failed to delete quiz:', err);
    } finally {
      setDeleteTarget(null);
    }
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-extrabold text-slate-100 tracking-tight">
            Platform Quiz Oversight
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Review, publish/unpublish, or remove quizzes created across the platform.
          </p>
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
                      Title & Category
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-bold text-slate-400 uppercase">
                      Creator
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-bold text-slate-400 uppercase">
                      Mode
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-bold text-slate-400 uppercase">
                      Status
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-bold text-slate-400 uppercase">
                      Activity
                    </th>
                    <th className="px-6 py-3 text-right text-xs font-bold text-slate-400 uppercase">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/80">
                  {quizzes.map((q) => (
                    <tr key={q._id} className="hover:bg-slate-800/30">
                      <td className="px-6 py-4">
                        <div className="text-sm font-bold text-slate-100">
                          {q.title}
                        </div>
                        <div className="text-xs text-slate-400">{q.category}</div>
                      </td>
                      <td className="px-6 py-4 text-xs text-slate-300">
                        {q.createdBy?.name || 'Unknown'}
                        <div className="text-slate-500">{q.createdBy?.email}</div>
                      </td>
                      <td className="px-6 py-4">
                        <Badge variant={q.mode === 'live' ? 'warning' : 'primary'}>
                          {q.mode}
                        </Badge>
                      </td>
                      <td className="px-6 py-4">
                        <Badge
                          variant={
                            q.status === 'published' ? 'success' : 'secondary'
                          }
                        >
                          {q.status}
                        </Badge>
                      </td>
                      <td className="px-6 py-4 text-xs text-slate-300">
                        {q.questionCount} Qs • {q.attemptCount} attempts
                      </td>
                      <td className="px-6 py-4 text-right space-x-2 whitespace-nowrap">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => toggleStatus(q)}
                        >
                          {q.status === 'published' ? 'Unpublish' : 'Publish'}
                        </Button>
                        <Button
                          size="sm"
                          variant="danger"
                          onClick={() => setDeleteTarget(q)}
                        >
                          <Trash2 size={13} />
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        )}
      </div>

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        title="Delete Quiz?"
        message={`Remove "${deleteTarget?.title}" from Quizify?`}
        confirmText="Delete"
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </DashboardLayout>
  );
};

export default AdminQuizzes;
