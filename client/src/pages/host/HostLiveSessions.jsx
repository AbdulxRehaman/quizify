import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Radio, Play, ExternalLink } from 'lucide-react';
import api from '../../services/api';
import DashboardLayout from '../../layouts/DashboardLayout';
import Card from '../../components/Card';
import Select from '../../components/Select';
import Button from '../../components/Button';
import Badge from '../../components/Badge';
import Loader from '../../components/Loader';

const HostLiveSessions = () => {
  const navigate = useNavigate();
  const [quizzes, setQuizzes] = useState([]);
  const [sessions, setSessions] = useState([]);
  const [selectedQuizId, setSelectedQuizId] = useState('');
  const [autoAdvance, setAutoAdvance] = useState(true);
  const [creating, setCreating] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadData = async () => {
      try {
        const [quizRes, sessionRes] = await Promise.all([
          api.get('/quizzes'),
          api.get('/live/sessions')
        ]);
        const qList = quizRes.data.data || [];
        setQuizzes(qList);
        if (qList.length > 0) setSelectedQuizId(qList[0]._id);
        setSessions(sessionRes.data.data || []);
      } catch (err) {
        console.error('Failed to load live sessions:', err);
      } finally {
        setLoading(false);
      }
    };
    loadData();
  }, []);

  const handleCreateSession = async (e) => {
    e.preventDefault();
    if (!selectedQuizId) return;
    setCreating(true);
    try {
      const res = await api.post('/live/sessions', {
        quizId: selectedQuizId,
        autoAdvance
      });
      navigate(`/host/live/${res.data.data.gamePin}`);
    } catch (err) {
      console.error('Failed to create live session:', err);
    } finally {
      setCreating(false);
    }
  };

  if (loading) {
    return (
      <DashboardLayout>
        <div className="flex justify-center py-20">
          <Loader />
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <div className="space-y-8">
        <div>
          <h1 className="text-3xl font-extrabold text-slate-100 tracking-tight">
            Live Quiz Sessions
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Generate a Game PIN for any quiz or manage your active and past live rooms.
          </p>
        </div>

        <Card title="Launch a New Live Room">
          {quizzes.length === 0 ? (
            <div className="text-sm text-slate-400 flex items-center justify-between">
              <span>Create a quiz first before hosting a live room.</span>
              <Link to="/host/quizzes/new">
                <Button size="sm">Create Quiz</Button>
              </Link>
            </div>
          ) : (
            <form
              onSubmit={handleCreateSession}
              className="grid grid-cols-1 md:grid-cols-3 gap-4 items-end"
            >
              <Select
                label="Select Quiz"
                value={selectedQuizId}
                onChange={(e) => setSelectedQuizId(e.target.value)}
                options={quizzes.map((q) => ({
                  value: q._id,
                  label: `${q.title} (${q.questionCount} Qs)`
                }))}
                required
              />

              <label className="flex items-center space-x-2.5 bg-slate-800 border border-slate-700 rounded-lg px-4 py-2.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={autoAdvance}
                  onChange={(e) => setAutoAdvance(e.target.checked)}
                />
                <span className="text-xs font-semibold text-slate-200">
                  Auto-advance questions after timer
                </span>
              </label>

              <Button
                type="submit"
                disabled={creating || !selectedQuizId}
                className="flex items-center justify-center space-x-2 py-2.5"
              >
                <Play size={16} />
                <span>{creating ? 'Generating PIN...' : 'Generate Game PIN'}</span>
              </Button>
            </form>
          )}
        </Card>

        <Card noPadding title="Session History">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-800">
              <thead className="bg-slate-900/60">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-bold text-slate-400 uppercase">
                    Game PIN
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-bold text-slate-400 uppercase">
                    Quiz
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-bold text-slate-400 uppercase">
                    Status
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-bold text-slate-400 uppercase">
                    Players
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-bold text-slate-400 uppercase">
                    Created
                  </th>
                  <th className="px-6 py-3 text-right text-xs font-bold text-slate-400 uppercase">
                    Control
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/80">
                {sessions.map((s) => (
                  <tr key={s._id} className="hover:bg-slate-800/30">
                    <td className="px-6 py-4 font-mono font-bold text-indigo-400 text-base">
                      {s.gamePin}
                    </td>
                    <td className="px-6 py-4 text-sm font-semibold text-slate-100">
                      {s.quiz?.title || 'Quiz'}
                    </td>
                    <td className="px-6 py-4">
                      <Badge
                        variant={
                          s.status === 'completed'
                            ? 'secondary'
                            : s.status === 'lobby'
                            ? 'warning'
                            : 'success'
                        }
                      >
                        {s.status.replace('_', ' ')}
                      </Badge>
                    </td>
                    <td className="px-6 py-4 text-sm text-slate-300">
                      {s.participants?.length || 0}
                    </td>
                    <td className="px-6 py-4 text-xs text-slate-400">
                      {new Date(s.createdAt).toLocaleString()}
                    </td>
                    <td className="px-6 py-4 text-right">
                      <Link to={`/host/live/${s.gamePin}`}>
                        <Button size="sm" variant="outline" className="inline-flex items-center space-x-1">
                          <Radio size={13} />
                          <span>{s.status === 'completed' ? 'Results' : 'Open Room'}</span>
                          <ExternalLink size={12} />
                        </Button>
                      </Link>
                    </td>
                  </tr>
                ))}
                {sessions.length === 0 && (
                  <tr>
                    <td colSpan={6} className="px-6 py-8 text-center text-sm text-slate-500">
                      No live sessions hosted yet.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </Card>
      </div>
    </DashboardLayout>
  );
};

export default HostLiveSessions;
