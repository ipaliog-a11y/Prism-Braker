import React from 'react';
import { motion } from 'motion/react';
import { Trophy, X } from 'lucide-react';
import type { LeaderboardEntry } from '../game/types';

interface LeaderboardModalProps {
  entries: LeaderboardEntry[];
  onClose: () => void;
}

function formatShortDate(iso: string): string {
  try {
    const d = new Date(iso);
    return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
  } catch {
    return '';
  }
}

export const LeaderboardModal: React.FC<LeaderboardModalProps> = ({ entries, onClose }) => {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.16 }}
      className="fixed inset-0 z-40 flex items-center justify-center p-4 bg-slate-950/65"
      onClick={onClose}
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.96, y: 10 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.96, y: 10 }}
        transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-lg rounded-xl border border-slate-300 dark:border-slate-700/80 bg-white dark:bg-[#0D1322] p-6 shadow-2xl"
        role="dialog"
        aria-modal="true"
        aria-labelledby="leaderboard-title"
      >
        <div className="flex items-center justify-between gap-4 pb-4 border-b border-slate-200 dark:border-slate-800">
          <div className="flex items-center gap-2.5">
            <Trophy className="w-5 h-5 text-amber-500 dark:text-amber-400" />
            <h2 id="leaderboard-title" className="font-display text-xl font-bold text-slate-900 dark:text-white">
              Local Leaderboard
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="h-9 w-9 inline-flex items-center justify-center rounded-lg text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            aria-label="Close leaderboard"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="py-4 max-h-[60vh] overflow-y-auto">
          {entries.length === 0 ? (
            <div className="py-10 text-center">
              <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
                No scores recorded yet.
              </p>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                Complete a run to save your callsign and claim the top rank.
              </p>
            </div>
          ) : (
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                  <th className="py-2 pr-2 w-10">Rank</th>
                  <th className="py-2 px-2">Player</th>
                  <th className="py-2 px-2 text-right">Score</th>
                  <th className="py-2 px-2 text-right">Stage</th>
                  <th className="py-2 px-2 text-right hidden sm:table-cell">Combo</th>
                  <th className="py-2 pl-2 text-right hidden sm:table-cell">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70 text-sm">
                {entries.map((entry, idx) => (
                  <tr
                    key={entry.id}
                    className={
                      idx === 0
                        ? 'text-slate-900 dark:text-white font-semibold'
                        : 'text-slate-700 dark:text-slate-300'
                    }
                  >
                    <td className="py-2.5 pr-2 font-mono tabular-nums text-xs text-slate-500 dark:text-slate-400">
                      #{idx + 1}
                    </td>
                    <td className="py-2.5 px-2 font-mono font-bold tracking-wide">
                      {entry.callsign}
                    </td>
                    <td className="py-2.5 px-2 text-right font-mono tabular-nums text-cyan-700 dark:text-cyan-400 font-semibold">
                      {entry.score.toLocaleString()}
                    </td>
                    <td className="py-2.5 px-2 text-right font-mono tabular-nums text-xs">
                      {entry.stage}
                    </td>
                    <td className="py-2.5 px-2 text-right font-mono tabular-nums text-xs hidden sm:table-cell">
                      {entry.maxCombo}x
                    </td>
                    <td className="py-2.5 pl-2 text-right text-xs text-slate-500 dark:text-slate-400 hidden sm:table-cell">
                      {formatShortDate(entry.dateIso)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        <div className="pt-3 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <span className="text-xs text-slate-500 dark:text-slate-400">
            Top 10 runs saved locally
          </span>
          <button
            type="button"
            onClick={onClose}
            className="h-9 px-4 rounded-lg bg-slate-900 dark:bg-cyan-500 text-white dark:text-slate-950 text-xs font-semibold hover:bg-slate-800 dark:hover:bg-cyan-400 transition-colors"
          >
            Close
          </button>
        </div>
      </motion.div>
    </motion.div>
  );
};
