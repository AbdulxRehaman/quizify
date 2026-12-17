import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  PlusCircle,
  ListChecks,
  Radio,
  Users,
  ArrowRight,
  Play
} from 'lucide-react';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import Card from '../../components/Card';
import Button from '../../components/Button';
import Badge from '../../components/Badge';
import Loader from '../../components/Loader';

const HostDashboard = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [quizzes, setQuizzes] = useState([]);
  const [sessions, setSessions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [launchingId, setLaunchingId] = useState(null);

  useEffect(() => {
    const loadHostData = async () => {
      try {
        const [quizRes, sessionRes] = await Promise.all([
          api.get('/quizzes'),
          api.get('/live/sessions')
        ]);
        setQuizzes(quizRes.data.data || []);
        setSessions(sessionRes.data.data || []);
      } catch (err) {
        console.error('Error loading host dashboard:', err);
      } finally {
        setLoading(false);
      }
    };
    loadHostData();
  }, []);

  const handleLaunchLive = async (quizId) => {
    setLaunchingId(quizId);
    try {
      const res = await api.post('/live/sessions', { quizId, autoAdvance: true });
      navigate(`/host/live/${res.data.data.gamePin}`);
    } catch (err) {
      console.error('Failed to launch live session:', err);
    } finally {
      setLaunchingId(null);
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center py-20">
        <Loader />
      </div>
    );
  }

  const totalAttempts = quizzes.reduce((sum, q) => sum + (q.attemptCount || 0), 0);
  const activeSessions = sessions.filter((s) => s.status !== 'completed');

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold text-slate-100 tracking-tight">
            Host Studio — {user?.name}
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Build quizzes, launch live Game PIN sessions, and track student engagement.
          </p>
        </div>

        <div className="flex items-center space-x-3">
          <Link to="/host/live">
            <Button variant="outline" className="flex items-center space-x-1.5">
              <Radio size={16} />
              <span>Live Rooms</span>
            </Button>
          </Link>
          <Link to="/host/quizzes/new">
            <Button className="flex items-center space-x-1.5">
              <PlusCircle size={16} />
              <span>Create Quiz</span>
            </Button>
          </Link>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card>
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-bold uppercase text-slate-400">My Quizzes</p>
              <p className="text-3xl font-extrabold text-slate-100 mt-1">
                {quizzes.length}
              </p>
            </div>
            <div className="h-11 w-11 rounded-xl bg-indigo-500/15 text-indigo-400 flex items-center justify-center">
              <ListChecks size={22} />
            </div>
          </div>
        </Card>

        <Card>
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-bold uppercase text-slate-400">Live Sessions</p>
              <p className="text-3xl font-extrabold text-emerald-400 mt-1">
                {sessions.length}{' '}
                <span className="text-xs text-slate-400 font-normal">
                  ({activeSessions.length} active)
                </span>
              </p>
            </div>
            <div className="h-11 w-11 rounded-xl bg-emerald-500/15 text-emerald-400 flex items-center justify-center">
              <Radio size={22} />
            </div>
          </div>
        </Card>

        <Card>
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-bold uppercase text-slate-400">
                Standard Attempts
              </p>
              <p className="text-3xl font-extrabold text-violet-400 mt-1">
                {totalAttempts}
              </p>
            </div>
            <div className="h-11 w-11 rounded-xl bg-violet-500/15 text-violet-400 flex items-center justify-center">
              <Users size={22} />
            </div>
          </div>
        </Card>
      </div>

      {/* Recent Quizzes */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-bold text-slate-100">Your Quizzes</h2>
          <Link
            to="/host/quizzes"
            className="text-sm font-medium text-indigo-400 hover:underline flex items-center space-x-1"
          >
            <span>Manage all</span>
            <ArrowRight size={14} />
          </Link>
        </div>

        {quizzes.length === 0 ? (
          <Card className="text-center py-8">
            <p className="text-sm text-slate-400 mb-4">
              You haven't created any quizzes yet.
            </p>
            <Link to="/host/quizzes/new">
              <Button>Create Your First Quiz</Button>
            </Link>
          </Card>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {quizzes.slice(0, 6).map((quiz) => (
              <Card key={quiz._id} className="flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <Badge variant={quiz.mode === 'live' ? 'warning' : 'primary'}>
                      {quiz.mode}
                    </Badge>
                    <Badge variant={quiz.status === 'published' ? 'success' : 'secondary'}>
                      {quiz.status}
                    </Badge>
                  </div>
                  <h3 className="text-lg font-bold text-slate-100 mb-1">
                    {quiz.title}
                  </h3>
                  <p className="text-xs text-slate-400 mb-3">
                    {quiz.category} • {quiz.questionCount} questions • {quiz.totalPoints} pts
                  </p>
                </div>

                <div className="pt-3 border-t border-slate-800 flex items-center space-x-2">
                  <Link to={`/host/quizzes/${quiz._id}/edit`} className="flex-1">
                    <Button variant="outline" size="sm" className="w-full">
                      Edit
                    </Button>
                  </Link>
                  <Button
                    size="sm"
                    onClick={() => handleLaunchLive(quiz._id)}
                    disabled={launchingId === quiz._id}
                    className="flex-1 flex items-center justify-center space-x-1"
                  >
                    <Play size={13} />
                    <span>{launchingId === quiz._id ? 'Starting...' : 'Host Live'}</span>
                  </Button>
                </div>
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default HostDashboard;
