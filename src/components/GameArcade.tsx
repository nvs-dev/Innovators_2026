import React, { useState } from 'react';
import { ArrowRight, ClipboardCheck } from 'lucide-react';
import { ASSESSMENT_GAMES, AssessmentDef, RewardItem } from '../data/assessments';
import { AssessmentResult, StudentProfile, formatTimeAgo } from '../types';
import { AvishMascot } from './AvishMascot';
import { ShellMateChatbot } from './ShellMateChatbot';

interface GameArcadeProps {
  profile: StudentProfile;
  assessments: AssessmentResult[];
  onPlayGame: (test: AssessmentDef) => void;
  onUnlockReward: (item: RewardItem) => Promise<void>;
  onEquipReward: (rewardId: string) => Promise<void>;
}

export const GameArcade: React.FC<GameArcadeProps> = ({
  profile,
  assessments,
  onPlayGame: onStartTest,
}) => {
  const [filter, setFilter] = useState<'all' | 'clinical' | 'wellbeing'>('all');

  const latestByCode = new Map<string, AssessmentResult>();
  assessments.forEach((a) => {
    if (!latestByCode.has(a.testCode)) {
      latestByCode.set(a.testCode, a);
    }
  });

  const filteredTests = ASSESSMENT_GAMES.filter((t) =>
    filter === 'all' ? true : t.category === filter,
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-white">
            Mental Health & Personality Tests
          </h2>
          <p className="text-sm text-sky-200/80 mt-1">
            Chat with Shelly first to see which screening fits you best, then take any validated questionnaire below.
          </p>
        </div>

        <AvishMascot
          size="sm"
          animation="float"
          accessory={profile.equippedAccessory}
        />
      </div>

      {/* Step 1: Guided AI recommendation chat before taking a test */}
      <ShellMateChatbot profile={profile} onLaunchGame={onStartTest} compact />

      {/* Filter Tabs */}
      <div className="flex flex-wrap items-center gap-1 p-1 rounded-xl bg-slate-950/60 border border-sky-200/15 w-fit">
        {(
          [
            ['all', 'All Tests (18)'],
            ['clinical', 'Early-Risk Screeners (10)'],
            ['wellbeing', 'Personality & Wellbeing (8)'],
          ] as const
        ).map(([key, label]) => (
          <button
            key={key}
            type="button"
            onClick={() => setFilter(key)}
            className={`px-3.5 py-2 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
              filter === key
                ? 'bg-sky-400 text-slate-950'
                : 'text-sky-200/80 hover:text-white'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {filteredTests.map((test) => {
          const latest = latestByCode.get(test.code);
          return (
            <div
              key={test.code}
              className="glass-panel rounded-2xl p-5 border border-sky-200/15 flex flex-col justify-between gap-4 hover:border-sky-300/40 transition-colors"
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs text-sky-200/80">
                  <span className="font-mono font-semibold text-white">{test.code}</span>
                  <span>
                    {test.questions.length} items · {test.duration}
                  </span>
                </div>
                <h3 className="font-display text-lg font-bold text-white leading-snug">
                  {test.title}
                </h3>
                <p className="text-xs text-sky-100/80 leading-relaxed">
                  {test.description}
                </p>
              </div>

              <div className="pt-3 border-t border-sky-200/10 flex items-center justify-between gap-3">
                <span className="text-xs text-sky-200/80 truncate">
                  {latest
                    ? `${latest.severityLabel} · ${formatTimeAgo(latest.createdAt)}`
                    : test.focus}
                </span>
                <button
                  type="button"
                  onClick={() => onStartTest(test)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-sky-400 hover:bg-sky-300 text-slate-950 font-semibold text-xs transition-colors whitespace-nowrap shrink-0"
                >
                  <ClipboardCheck className="w-3.5 h-3.5" />
                  Start Test
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
