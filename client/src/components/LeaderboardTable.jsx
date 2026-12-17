import React from 'react';
import { Trophy, Medal } from 'lucide-react';
import Badge from './Badge';

const LeaderboardTable = ({
  entries = [],
  currentUserId,
  mode = 'live',
  emptyText = 'No leaderboard entries yet.'
}) => {
  if (!entries.length) {
    return (
      <div className="text-center py-8 text-sm text-slate-400 border border-slate-800 rounded-xl bg-slate-900/30">
        {emptyText}
      </div>
    );
  }

  const getRankBadge = (rank) => {
    if (rank === 1) {
      return (
        <span className="inline-flex items-center justify-center h-7 w-7 rounded-full bg-amber-500/20 text-amber-400 border border-amber-500/30 font-bold text-xs">
          <Trophy size={14} />
        </span>
      );
    }
    if (rank === 2) {
      return (
        <span className="inline-flex items-center justify-center h-7 w-7 rounded-full bg-slate-300/15 text-slate-200 border border-slate-400/30 font-bold text-xs">
          <Medal size={14} />
        </span>
      );
    }
    if (rank === 3) {
      return (
        <span className="inline-flex items-center justify-center h-7 w-7 rounded-full bg-orange-500/20 text-orange-400 border border-orange-500/30 font-bold text-xs">
          <Medal size={14} />
        </span>
      );
    }
    return (
      <span className="inline-flex items-center justify-center h-7 w-7 rounded-full bg-slate-800 text-slate-400 font-semibold text-xs">
        {rank}
      </span>
    );
  };

  return (
    <div className="overflow-x-auto rounded-xl border border-slate-800 bg-slate-900/30">
      <table className="min-w-full divide-y divide-slate-800">
        <thead className="bg-slate-900/70">
          <tr>
            <th className="px-4 py-3 text-left text-xs font-bold text-slate-400 uppercase tracking-wider">
              Rank
            </th>
            <th className="px-4 py-3 text-left text-xs font-bold text-slate-400 uppercase tracking-wider">
              Player
            </th>
            <th className="px-4 py-3 text-right text-xs font-bold text-slate-400 uppercase tracking-wider">
              Score
            </th>
            <th className="px-4 py-3 text-right text-xs font-bold text-slate-400 uppercase tracking-wider">
              {mode === 'live' ? 'Correct' : 'Accuracy'}
            </th>
            <th className="px-4 py-3 text-right text-xs font-bold text-slate-400 uppercase tracking-wider">
              {mode === 'live' ? 'Avg Speed' : 'Time'}
            </th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-800/70">
          {entries.map((entry, idx) => {
            const rank = entry.rank || idx + 1;
            const entryUserId = entry.user || entry.studentId;
            const isMe =
              currentUserId && entryUserId && String(entryUserId) === String(currentUserId);
            const displayName = entry.nickname || entry.name || 'Player';

            return (
              <tr
                key={`${entryUserId || displayName}-${rank}`}
                className={
                  isMe ? 'bg-indigo-500/10' : 'hover:bg-slate-800/30 transition-colors'
                }
              >
                <td className="px-4 py-3 whitespace-nowrap">{getRankBadge(rank)}</td>
                <td className="px-4 py-3 whitespace-nowrap">
                  <div className="flex items-center space-x-2">
                    <span className="text-sm font-semibold text-slate-100">
                      {displayName}
                    </span>
                    {isMe && <Badge variant="primary">You</Badge>}
                  </div>
                </td>
                <td className="px-4 py-3 whitespace-nowrap text-right text-sm font-bold text-indigo-400">
                  {entry.score ?? 0} pts
                </td>
                <td className="px-4 py-3 whitespace-nowrap text-right text-sm text-slate-300">
                  {mode === 'live'
                    ? `${entry.correctCount ?? 0}`
                    : `${entry.accuracy ?? 0}%`}
                </td>
                <td className="px-4 py-3 whitespace-nowrap text-right text-xs text-slate-400">
                  {mode === 'live'
                    ? `${((entry.avgResponseTimeMs || 0) / 1000).toFixed(2)}s`
                    : `${entry.timeTaken || 0}s`}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
};

export default LeaderboardTable;
