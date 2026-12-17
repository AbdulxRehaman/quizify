import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  BookOpen,
  Radio,
  Trophy,
  Target,
  Clock,
  ArrowRight,
  Sparkles,
  CheckCircle2
} from 'lucide-react';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import Card from '../../components/Card';
import Button from '../../components/Button';
import Badge from '../../components/Badge';
import Loader from '../../components/Loader';

const StudentDashboard = () => {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [pin, setPin] = useState('');
  const [quizzes, setQuizzes] = useState([]);
  const [attempts, setAttempts] = useState([]);
  const [stats, setStats] = useState({
    totalAttempts: 0,
    totalScore: 0,
    avgAccuracy: 0,
    bestAccuracy: 0
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchDashboardData = async () => {
      try {
        const [quizRes, attemptRes] = await Promise.all([
          api.get('/quizzes'),
          api.get('/attempts/my')
        ]);
        setQuizzes(quizRes.data.data || []);
        setAttempts(attemptRes.data.data?.attempts || []);
        setStats(
          attemptRes.data.data?.stats || {
            totalAttempts: 0,
            totalScore: 0,
            avgAccuracy: 0,
            bestAccuracy: 0
          }
        );
      } catch (err) {
        console.error('Failed to load student dashboard:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchDashboardData();
  }, []);

  const handleJoinPin = (e) => {
    e.preventDefault();
    const cleanPin = pin.trim();
    if (!cleanPin) return;
    navigate(`/live/join?pin=${encodeURIComponent(cleanPin)}`);
  };

  if (loading) {
    return (
      <div className="flex justify-center py-20">
        <Loader />
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold text-slate-100 tracking-tight">
            Welcome back, {user?.name}
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Practice standard quizzes or enter a Game PIN to compete live.
          </p>
        </div>

        <form onSubmit={handleJoinPin} className="flex items-center space-x-2">
          <input
            type="text"
            value={pin}
            onChange={(e) => setPin(e.target.value)}
            placeholder="Enter 6-digit Game PIN"
            maxLength={6}
            className="bg-slate-800 border border-slate-700 text-slate-100 rounded-lg px-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 w-48 tracking-widest font-mono"
          />
          <Button type="submit" className="flex items-center space-x-1.5">
            <Radio size={16} />
            <span>Join Live</span>
          </Button>
        </form>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-slate-400">
                Attempts
              </p>
              <p className="text-3xl font-extrabold text-slate-100 mt-1">
                {stats.totalAttempts}
              </p>
            </div>
            <div className="h-11 w-11 rounded-xl bg-indigo-500/15 text-indigo-400 flex items-center justify-center">
              <CheckCircle2 size={22} />
            </div>
          </div>
        </Card>

        <Card>
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-slate-400">
                Avg Accuracy
              </p>
              <p className="text-3xl font-extrabold text-emerald-400 mt-1">
                {stats.avgAccuracy}%
              </p>
            </div>
            <div className="h-11 w-11 rounded-xl bg-emerald-500/15 text-emerald-400 flex items-center justify-center">
              <Target size={22} />
            </div>
          </div>
        </Card>

        <Card>
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-slate-400">
                Best Score %
              </p>
              <p className="text-3xl font-extrabold text-amber-400 mt-1">
                {stats.bestAccuracy}%
              </p>
            </div>
            <div className="h-11 w-11 rounded-xl bg-amber-500/15 text-amber-400 flex items-center justify-center">
              <Trophy size={22} />
            </div>
          </div>
        </Card>

        <Card>
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-slate-400">
                Total Points
              </p>
              <p className="text-3xl font-extrabold text-violet-400 mt-1">
                {stats.totalScore}
              </p>
            </div>
            <div className="h-11 w-11 rounded-xl bg-violet-500/15 text-violet-400 flex items-center justify-center">
              <Sparkles size={22} />
            </div>
          </div>
        </Card>
      </div>

      {/* Available Standard Quizzes */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-bold text-slate-100 flex items-center space-x-2">
            <BookOpen size={20} className="text-indigo-400" />
            <span>Available Standard Quizzes</span>
          </h2>
          <Link
            to="/student/quizzes"
            className="text-sm font-medium text-indigo-400 hover:text-indigo-300 flex items-center space-x-1"
          >
            <span>View all</span>
            <ArrowRight size={14} />
          </Link>
        </div>

        {quizzes.length === 0 ? (
          <Card>
            <p className="text-sm text-slate-400 text-center py-6">
              No published standard quizzes available yet.
            </p>
          </Card>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {quizzes.slice(0, 3).map((quiz) => (
              <Card key={quiz._id} className="flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <Badge variant="primary">{quiz.category}</Badge>
                    <span className="text-xs text-slate-400">
                      {quiz.questionCount} questions
                    </span>
                  </div>
                  <h3 className="text-lg font-bold text-slate-100 mb-1.5">
                    {quiz.title}
                  </h3>
                  <p className="text-xs text-slate-400 line-clamp-2 mb-4">
                    {quiz.description || 'Timed automated assessment quiz.'}
                  </p>
                </div>

                <div className="pt-3 border-t border-slate-800 flex items-center justify-between">
                  <span className="text-xs text-slate-400 flex items-center space-x-1">
                    <Clock size={13} />
                    <span>{quiz.totalPoints} pts max</span>
                  </span>
                  <Link to={`/student/quiz/${quiz._id}`}>
                    <Button size="sm">Start Quiz</Button>
                  </Link>
                </div>
              </Card>
            ))}
          </div>
        )}
      </div>

      {/* Recent Performance History */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-bold text-slate-100">Recent Attempts</h2>
          <Link
            to="/student/history"
            className="text-sm font-medium text-indigo-400 hover:text-indigo-300 flex items-center space-x-1"
          >
            <span>Full history</span>
            <ArrowRight size={14} />
          </Link>
        </div>

        <Card noPadding>
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-800">
              <thead className="bg-slate-900/60">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-bold text-slate-400 uppercase">
                    Quiz
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-bold text-slate-400 uppercase">
                    Score
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-bold text-slate-400 uppercase">
                    Accuracy
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-bold text-slate-400 uppercase">
                    Date
                  </th>
                  <th className="px-6 py-3 text-right text-xs font-bold text-slate-400 uppercase">
                    Review
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/80">
                {attempts.slice(0, 5).map((attempt) => (
                  <tr key={attempt._id} className="hover:bg-slate-800/30">
                    <td className="px-6 py-3.5 text-sm font-semibold text-slate-100">
                      {attempt.quiz?.title || 'Deleted Quiz'}
                    </td>
                    <td className="px-6 py-3.5 text-sm text-indigo-400 font-bold">
                      {attempt.score} / {attempt.totalPoints}
                    </td>
                    <td className="px-6 py-3.5">
                      <Badge
                        variant={
                          attempt.accuracy >= 70
                            ? 'success'
                            : attempt.accuracy >= 40
                            ? 'warning'
                            : 'danger'
                        }
                      >
                        {attempt.accuracy}%
                      </Badge>
                    </td>
                    <td className="px-6 py-3.5 text-xs text-slate-400">
                      {new Date(attempt.submittedAt).toLocaleDateString()}
                    </td>
                    <td className="px-6 py-3.5 text-right">
                      <Link to={`/student/results/${attempt._id}`}>
                        <Button variant="outline" size="sm">
                          View
                        </Button>
                      </Link>
                    </td>
                  </tr>
                ))}
                {attempts.length === 0 && (
                  <tr>
                    <td
                      colSpan={5}
                      className="px-6 py-8 text-center text-sm text-slate-500"
                    >
                      You haven't attempted any quizzes yet.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </Card>
      </div>
    </div>
  );
};

export default StudentDashboard;
