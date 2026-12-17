import React, { useEffect, useState } from 'react';
import { Trophy } from 'lucide-react';
import api from '../../services/api';
import DashboardLayout from '../../layouts/DashboardLayout';
import Card from '../../components/Card';
import Badge from '../../components/Badge';
import Button from '../../components/Button';
import Loader from '../../components/Loader';
import Modal from '../../components/Modal';
import LeaderboardTable from '../../components/LeaderboardTable';

const AdminSessions = () => {
  const [sessions, setSessions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedSession, setSelectedSession] = useState(null);

  useEffect(() => {
    const fetchSessions = async () => {
      try {
        const res = await api.get('/admin/sessions');
        setSessions(res.data.data || []);
      } catch (err) {
        console.error('Failed to load live sessions:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchSessions();
  }, []);

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-extrabold text-slate-100 tracking-tight">
            Live Session Monitor
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Inspect active and completed live quiz rooms across all hosts.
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
                      PIN
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-bold text-slate-400 uppercase">
                      Quiz
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-bold text-slate-400 uppercase">
                      Host
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-bold text-slate-400 uppercase">
                      Status
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-bold text-slate-400 uppercase">
                      Players
                    </th>
                    <th className="px-6 py-3 text-right text-xs font-bold text-slate-400 uppercase">
                      Standings
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/80">
                  {sessions.map((s) => (
                    <tr key={s._id} className="hover:bg-slate-800/30">
                      <td className="px-6 py-4 font-mono font-bold text-indigo-400">
                        {s.gamePin}
                      </td>
                      <td className="px-6 py-4 text-sm font-semibold text-slate-100">
                        {s.quiz?.title || 'Quiz'}
                      </td>
                      <td className="px-6 py-4 text-xs text-slate-300">
                        {s.host?.name || 'Host'}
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
                      <td className="px-6 py-4 text-right">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => setSelectedSession(s)}
                          className="inline-flex items-center space-x-1"
                        >
                          <Trophy size={13} />
                          <span>Leaderboard</span>
                        </Button>
                      </td>
                    </tr>
                  ))}
                  {sessions.length === 0 && (
                    <tr>
                      <td
                        colSpan={6}
                        className="px-6 py-8 text-center text-sm text-slate-500"
                      >
                        No live sessions recorded yet.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </Card>
        )}
      </div>

      <Modal
        isOpen={Boolean(selectedSession)}
        onClose={() => setSelectedSession(null)}
        title={`Standings — PIN #${selectedSession?.gamePin}`}
        size="lg"
      >
        <LeaderboardTable
          entries={selectedSession?.leaderboard || []}
          mode="live"
          emptyText="No leaderboard data recorded for this session yet."
        />
      </Modal>
    </DashboardLayout>
  );
};

export default AdminSessions;
