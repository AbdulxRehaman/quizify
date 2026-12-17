import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { History } from 'lucide-react';
import api from '../../services/api';
import DashboardLayout from '../../layouts/DashboardLayout';
import Card from '../../components/Card';
import Badge from '../../components/Badge';
import Button from '../../components/Button';
import Loader from '../../components/Loader';
import EmptyState from '../../components/EmptyState';

const MyHistory = () => {
  const [attempts, setAttempts] = useState([]);
  const [stats, setStats] = useState({
    totalAttempts: 0,
    avgAccuracy: 0,
    bestAccuracy: 0,
    totalScore: 0
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchHistory = async () => {
      try {
        const res = await api.get('/attempts/my');
        setAttempts(res.data.data?.attempts || []);
        setStats(res.data.data?.stats || {});
      } catch (err) {
        console.error('Failed to load history:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchHistory();
  }, []);

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-extrabold text-slate-100 tracking-tight">
            Performance History
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Track your scores, accuracy, and detailed answer reviews over time.
          </p>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <Card>
            <p className="text-xs uppercase font-bold text-slate-400">Total Attempts</p>
            <p className="text-2xl font-extrabold text-slate-100 mt-1">
              {stats.totalAttempts || 0}
            </p>
          </Card>
          <Card>
            <p className="text-xs uppercase font-bold text-slate-400">Avg Accuracy</p>
            <p className="text-2xl font-extrabold text-emerald-400 mt-1">
              {stats.avgAccuracy || 0}%
            </p>
          </Card>
          <Card>
            <p className="text-xs uppercase font-bold text-slate-400">Best Accuracy</p>
            <p className="text-2xl font-extrabold text-amber-400 mt-1">
              {stats.bestAccuracy || 0}%
            </p>
          </Card>
          <Card>
            <p className="text-xs uppercase font-bold text-slate-400">Cumulative Points</p>
            <p className="text-2xl font-extrabold text-indigo-400 mt-1">
              {stats.totalScore || 0}
            </p>
          </Card>
        </div>

        {loading ? (
          <div className="flex justify-center py-16">
            <Loader />
          </div>
        ) : attempts.length === 0 ? (
          <EmptyState
            icon={History}
            title="No attempts yet"
            description="Complete a standard quiz to see your performance analytics here."
            action={
              <Link to="/student/quizzes">
                <Button>Browse Quizzes</Button>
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
                      Quiz Title
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-bold text-slate-400 uppercase">
                      Category
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-bold text-slate-400 uppercase">
                      Score
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-bold text-slate-400 uppercase">
                      Accuracy
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-bold text-slate-400 uppercase">
                      Time
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-bold text-slate-400 uppercase">
                      Submitted
                    </th>
                    <th className="px-6 py-3 text-right text-xs font-bold text-slate-400 uppercase">
                      Action
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/80">
                  {attempts.map((a) => (
                    <tr key={a._id} className="hover:bg-slate-800/30">
                      <td className="px-6 py-4 text-sm font-semibold text-slate-100">
                        {a.quiz?.title || 'Quiz Removed'}
                      </td>
                      <td className="px-6 py-4">
                        <Badge variant="primary">{a.quiz?.category || 'General'}</Badge>
                      </td>
                      <td className="px-6 py-4 text-sm font-bold text-indigo-400">
                        {a.score} / {a.totalPoints}
                      </td>
                      <td className="px-6 py-4">
                        <Badge
                          variant={
                            a.accuracy >= 70
                              ? 'success'
                              : a.accuracy >= 40
                              ? 'warning'
                              : 'danger'
                          }
                        >
                          {a.accuracy}%
                        </Badge>
                      </td>
                      <td className="px-6 py-4 text-xs text-slate-400">{a.timeTaken}s</td>
                      <td className="px-6 py-4 text-xs text-slate-400">
                        {new Date(a.submittedAt).toLocaleString()}
                      </td>
                      <td className="px-6 py-4 text-right">
                        <Link to={`/student/results/${a._id}`}>
                          <Button variant="outline" size="sm">
                            Review
                          </Button>
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        )}
      </div>
    </DashboardLayout>
  );
};

export default MyHistory;
