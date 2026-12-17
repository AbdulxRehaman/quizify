import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Users,
  BookOpen,
  Radio,
  CheckCircle2,
  ArrowRight
} from 'lucide-react';
import api from '../../services/api';
import Card from '../../components/Card';
import Badge from '../../components/Badge';
import Loader from '../../components/Loader';

const AdminDashboard = () => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchOverview = async () => {
      try {
        const res = await api.get('/admin/overview');
        setData(res.data.data);
      } catch (err) {
        console.error('Error loading admin overview:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchOverview();
  }, []);

  if (loading) {
    return (
      <div className="flex justify-center py-20">
        <Loader />
      </div>
    );
  }

  const stats = data?.stats || {};

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-extrabold text-slate-100 tracking-tight">
          Admin Platform Overview
        </h1>
        <p className="text-sm text-slate-400 mt-1">
          Monitor users, enforce role permissions, and oversee quiz & live session activity.
        </p>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-bold uppercase text-slate-400">Total Users</p>
              <p className="text-3xl font-extrabold text-slate-100 mt-1">
                {stats.totalUsers || 0}
              </p>
              <p className="text-[11px] text-slate-400 mt-1">
                {stats.studentsCount || 0} Students • {stats.hostsCount || 0} Hosts •{' '}
                {stats.adminsCount || 0} Admins
              </p>
            </div>
            <div className="h-11 w-11 rounded-xl bg-indigo-500/15 text-indigo-400 flex items-center justify-center">
              <Users size={22} />
            </div>
          </div>
        </Card>

        <Card>
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-bold uppercase text-slate-400">Total Quizzes</p>
              <p className="text-3xl font-extrabold text-emerald-400 mt-1">
                {stats.totalQuizzes || 0}
              </p>
              <p className="text-[11px] text-slate-400 mt-1">
                {stats.standardQuizzesCount || 0} Standard •{' '}
                {stats.liveQuizzesCount || 0} Live
              </p>
            </div>
            <div className="h-11 w-11 rounded-xl bg-emerald-500/15 text-emerald-400 flex items-center justify-center">
              <BookOpen size={22} />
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
                {stats.totalAttempts || 0}
              </p>
              <p className="text-[11px] text-slate-400 mt-1">
                Graded submissions
              </p>
            </div>
            <div className="h-11 w-11 rounded-xl bg-violet-500/15 text-violet-400 flex items-center justify-center">
              <CheckCircle2 size={22} />
            </div>
          </div>
        </Card>

        <Card>
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-bold uppercase text-slate-400">
                Live Sessions
              </p>
              <p className="text-3xl font-extrabold text-amber-400 mt-1">
                {stats.totalLiveSessions || 0}
              </p>
              <p className="text-[11px] text-slate-400 mt-1">
                {stats.activeLiveSessions || 0} currently active
              </p>
            </div>
            <div className="h-11 w-11 rounded-xl bg-amber-500/15 text-amber-400 flex items-center justify-center">
              <Radio size={22} />
            </div>
          </div>
        </Card>
      </div>

      {/* Recent Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card noPadding>
          <div className="border-b border-slate-800 px-6 py-4 flex items-center justify-between">
            <h3 className="font-bold text-slate-100">Recent Standard Attempts</h3>
            <Link
              to="/admin/quizzes"
              className="text-xs text-indigo-400 hover:underline flex items-center space-x-1"
            >
              <span>All Quizzes</span>
              <ArrowRight size={12} />
            </Link>
          </div>
          <div className="divide-y divide-slate-800/80">
            {(data?.recentAttempts || []).map((a) => (
              <div
                key={a._id}
                className="px-6 py-3.5 flex items-center justify-between text-sm"
              >
                <div>
                  <p className="font-semibold text-slate-100">
                    {a.student?.name || 'Student'}
                  </p>
                  <p className="text-xs text-slate-400">
                    {a.quiz?.title || 'Quiz'} • {a.score}/{a.totalPoints} pts
                  </p>
                </div>
                <Badge variant={a.accuracy >= 70 ? 'success' : 'warning'}>
                  {a.accuracy}%
                </Badge>
              </div>
            ))}
            {(!data?.recentAttempts || data.recentAttempts.length === 0) && (
              <p className="px-6 py-6 text-center text-xs text-slate-500">
                No recent attempts recorded.
              </p>
            )}
          </div>
        </Card>

        <Card noPadding>
          <div className="border-b border-slate-800 px-6 py-4 flex items-center justify-between">
            <h3 className="font-bold text-slate-100">Recent Live Sessions</h3>
            <Link
              to="/admin/sessions"
              className="text-xs text-indigo-400 hover:underline flex items-center space-x-1"
            >
              <span>Monitor</span>
              <ArrowRight size={12} />
            </Link>
          </div>
          <div className="divide-y divide-slate-800/80">
            {(data?.recentSessions || []).map((s) => (
              <div
                key={s._id}
                className="px-6 py-3.5 flex items-center justify-between text-sm"
              >
                <div>
                  <p className="font-semibold text-slate-100">
                    PIN #{s.gamePin} — {s.quiz?.title || 'Quiz'}
                  </p>
                  <p className="text-xs text-slate-400">
                    Host: {s.host?.name || 'Host'} • {s.participants?.length || 0} players
                  </p>
                </div>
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
              </div>
            ))}
            {(!data?.recentSessions || data.recentSessions.length === 0) && (
              <p className="px-6 py-6 text-center text-xs text-slate-500">
                No live sessions hosted yet.
              </p>
            )}
          </div>
        </Card>
      </div>
    </div>
  );
};

export default AdminDashboard;
