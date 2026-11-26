import React from 'react';
import { motion } from 'motion/react';
import {
  Compass,
  Crown,
  Flame,
  Orbit,
  ShieldCheck,
  Sparkles,
  Trophy,
  Zap,
} from 'lucide-react';
import type { AchievementDefinition, AchievementIconKey } from '../game/achievements';

export const AchievementBadgeIcon: React.FC<{
  icon: AchievementIconKey;
  className?: string;
}> = ({ icon, className = 'w-4 h-4' }) => {
  switch (icon) {
    case 'prism':
      return (
        <svg viewBox="0 0 20 20" className={className} fill="none" aria-hidden="true">
          <polygon
            points="10,2 18,10 10,18 2,10"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinejoin="round"
          />
          <polygon points="10,6 14,10 10,14 6,10" fill="currentColor" />
        </svg>
      );
    case 'shield':
      return <ShieldCheck className={className} />;
    case 'flame':
      return <Flame className={className} />;
    case 'crown':
      return <Crown className={className} />;
    case 'orbit':
      return <Orbit className={className} />;
    case 'zap':
      return <Zap className={className} />;
    case 'spark':
      return <Sparkles className={className} />;
    case 'trophy':
      return <Trophy className={className} />;
    case 'compass':
      return <Compass className={className} />;
  }
};

interface AchievementToastProps {
  achievement: AchievementDefinition;
  isDark: boolean;
}

export const AchievementToast: React.FC<AchievementToastProps> = ({ achievement, isDark }) => {
  const accent = isDark ? achievement.accentDark : achievement.accentLight;

  return (
    <motion.div
      initial={{ opacity: 0, y: 18, scale: 0.96 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: 10, scale: 0.96 }}
      transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
      className="pointer-events-none fixed bottom-4 right-4 z-50 w-[300px] max-w-[calc(100vw-2rem)] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0D1322] p-3.5 shadow-xl flex items-center gap-3"
      role="status"
      aria-live="polite"
    >
      <div
        className="w-10 h-10 rounded-lg shrink-0 flex items-center justify-center border"
        style={{
          color: accent,
          borderColor: `${accent}55`,
          backgroundColor: `${accent}18`,
        }}
      >
        <AchievementBadgeIcon icon={achievement.icon} className="w-5 h-5" />
      </div>

      <div className="min-w-0 flex-1">
        <div className="text-[11px] font-semibold text-cyan-700 dark:text-cyan-400 leading-tight">
          Achievement Unlocked
        </div>
        <div className="text-sm font-bold text-slate-900 dark:text-white truncate mt-0.5">
          {achievement.title}
        </div>
        <div className="text-[11px] text-slate-600 dark:text-slate-400 truncate">
          {achievement.description}
        </div>
      </div>
    </motion.div>
  );
};
