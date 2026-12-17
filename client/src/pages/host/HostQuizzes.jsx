import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { PlusCircle, Edit, Trash2, Play, ListChecks } from 'lucide-react';
import api from '../../services/api';
import DashboardLayout from '../../layouts/DashboardLayout';
import Card from '../../components/Card';
import Button from '../../components/Button';
import Badge from '../../components/Badge';
import SearchBar from '../../components/SearchBar';
import Loader from '../../components/Loader';
import EmptyState from '../../components/EmptyState';
import ConfirmDialog from '../../components/ConfirmDialog';

const HostQuizzes = () => {
  const navigate = useNavigate();
  const [quizzes, setQuizzes] = useState([]);
  const [search, setSearch] = useState('');
  const [modeFilter, setModeFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [launchingId, setLaunchingId] = useState(null);

  const loadQuizzes = async () => {
    setLoading(true);
    try {
      const res = await api.get('/quizzes', {
        params: { search, mode: modeFilter || undefined }
      });
      setQuizzes(res.data.data || []);
    } catch (err) {
      console.error('Error loading host quizzes:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const timer = setTimeout(loadQuizzes, 200);
    return () => clearTimeout(timer);
  }, [search, modeFilter]);

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await api.delete(`/quizzes/${deleteTarget._id}`);
      setQuizzes((prev) => prev.filter((q) => q._id !== deleteTarget._id));
    } catch (err) {
      console.error('Delete failed:', err);
    } finally {
      setDeleteTarget(null);
    }
  };

  const handleHostLive = async (quizId) => {
    setLaunchingId(quizId);
    try {
      const res = await api.post('/live/sessions', { quizId, autoAdvance: true });
      navigate(`/host/live/${res.data.data.gamePin}`);
    } catch (err) {
      console.error('Failed to start live session:', err);
    } finally {
      setLaunchingId(null);
    }
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-3xl font-extrabold text-slate-100 tracking-tight">
              My Quizzes
            </h1>
            <p className="text-sm text-slate-400 mt-1">
              Create, edit, publish, and launch live quiz sessions.
            </p>
          </div>
          <Link to="/host/quizzes/new">
            <Button className="flex items-center space-x-1.5">
              <PlusCircle size={16} />
              <span>New Quiz</span>
            </Button>
          </Link>
        </div>

        <div className="flex flex-col sm:flex-row gap-3 items-center justify-between">
          <div className="w-full sm:w-80">
            <SearchBar
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search your quizzes..."
            />
          </div>
          <div className="flex space-x-2">
            {['', 'standard', 'live'].map((m) => (
              <button
                key={m || 'all'}
                onClick={() => setModeFilter(m)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-semibold capitalize ${
                  modeFilter === m
                    ? 'bg-indigo-600 text-white'
                    : 'bg-slate-800 text-slate-400 hover:text-slate-200'
                }`}
              >
                {m || 'All Modes'}
              </button>
            ))}
          </div>
        </div>

        {loading ? (
          <div className="flex justify-center py-20">
            <Loader />
          </div>
        ) : quizzes.length === 0 ? (
          <EmptyState
            icon={ListChecks}
            title="No quizzes created yet"
            description="Create a standard or live quiz to get started."
            action={
              <Link to="/host/quizzes/new">
                <Button>Create Quiz</Button>
              </Link>
            }
          />
        ) : (
          <Card noPadding>
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-slate-800">
                <thead className="bg-slate-900/60">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-bold text-slate-400 uppercase">
                      Title
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-bold text-slate-400 uppercase">
                      Category
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-bold text-slate-400 uppercase">
                      Mode
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-bold text-slate-400 uppercase">
                      Status
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-bold text-slate-400 uppercase">
                      Questions
                    </th>
                    <th className="px-6 py-3 text-right text-xs font-bold text-slate-400 uppercase">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/80">
                  {quizzes.map((quiz) => (
                    <tr key={quiz._id} className="hover:bg-slate-800/30">
                      <td className="px-6 py-4">
                        <div className="text-sm font-bold text-slate-100">
                          {quiz.title}
                        </div>
                        <div className="text-xs text-slate-500">
                          {quiz.attemptCount || 0} standard attempts
                        </div>
                      </td>
                      <td className="px-6 py-4 text-xs text-slate-300">
                        {quiz.category}
                      </td>
                      <td className="px-6 py-4">
                        <Badge variant={quiz.mode === 'live' ? 'warning' : 'primary'}>
                          {quiz.mode}
                        </Badge>
                      </td>
                      <td className="px-6 py-4">
                        <Badge
                          variant={
                            quiz.status === 'published' ? 'success' : 'secondary'
                          }
                        >
                          {quiz.status}
                        </Badge>
                      </td>
                      <td className="px-6 py-4 text-xs text-slate-300">
                        {quiz.questionCount} ({quiz.totalPoints} pts)
                      </td>
                      <td className="px-6 py-4 text-right space-x-2 whitespace-nowrap">
                        <Button
                          size="sm"
                          onClick={() => handleHostLive(quiz._id)}
                          disabled={launchingId === quiz._id}
                          className="inline-flex items-center space-x-1"
                        >
                          <Play size={13} />
                          <span>Live</span>
                        </Button>
                        <Link to={`/host/quizzes/${quiz._id}/edit`}>
                          <Button variant="outline" size="sm">
                            <Edit size={13} />
                          </Button>
                        </Link>
                        <Button
                          variant="danger"
                          size="sm"
                          onClick={() => setDeleteTarget(quiz)}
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
        message={`Are you sure you want to delete "${deleteTarget?.title}"? This action cannot be undone.`}
        confirmText="Delete"
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </DashboardLayout>
  );
};

export default HostQuizzes;
