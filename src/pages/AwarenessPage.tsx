import React, { useEffect, useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  ExternalLink,
  Lock,
  Play,
  Unlock,
} from 'lucide-react';
import { AvishMascot } from '../components/AvishMascot';
import { AWARENESS_MODULES, AwarenessModule } from '../data/awareness';
import { playBubblePop, playPearlChime } from '../lib/sound';
import { StudentProfile } from '../types';

interface AwarenessPageProps {
  profile: StudentProfile;
  onUpdateProgress: (v1: number, v2: number, sem: number, total: number) => Promise<void>;
  onEnterHome: () => void;
  onSignOut: () => void;
}

export const AwarenessPage: React.FC<AwarenessPageProps> = ({
  profile,
  onUpdateProgress,
  onEnterHome,
  onSignOut,
}) => {
  const [activeId, setActiveId] = useState<'video1' | 'video2' | 'seminar'>('video1');
  const [v1, setV1] = useState(profile.awarenessVideo1 || 0);
  const [v2, setV2] = useState(profile.awarenessVideo2 || 0);
  const [sem, setSem] = useState(profile.awarenessSeminar || 0);
  const [playingId, setPlayingId] = useState<string | null>(null);
  const [selectedQuiz, setSelectedQuiz] = useState<Record<string, number>>({});
  const [quizFeedback, setQuizFeedback] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);

  const overall = Math.round((v1 + v2 + sem) / 3);
  const unlocked = overall >= 75;

  const activeModule = AWARENESS_MODULES.find((m) => m.id === activeId) || AWARENESS_MODULES[0];

  const getModuleProgress = (id: 'video1' | 'video2' | 'seminar') =>
    id === 'video1' ? v1 : id === 'video2' ? v2 : sem;

  const persistProgress = async (nextV1: number, nextV2: number, nextSem: number) => {
    const nextTotal = Math.round((nextV1 + nextV2 + nextSem) / 3);
    setSaving(true);
    try {
      await onUpdateProgress(nextV1, nextV2, nextSem, nextTotal);
    } finally {
      setSaving(false);
    }
  };

  const bumpProgress = async (id: 'video1' | 'video2' | 'seminar', value: number) => {
    const clamped = Math.min(100, Math.max(getModuleProgress(id), value));
    const nv1 = id === 'video1' ? clamped : v1;
    const nv2 = id === 'video2' ? clamped : v2;
    const nsem = id === 'seminar' ? clamped : sem;
    setV1(nv1);
    setV2(nv2);
    setSem(nsem);
    if (clamped >= 100) playPearlChime();
    else playBubblePop(1);
    await persistProgress(nv1, nv2, nsem);
  };

  // Gentle auto-progress while a user actively watches an embedded video session
  useEffect(() => {
    if (!playingId) return;
    const timer = window.setInterval(() => {
      if (playingId === 'video1') {
        setV1((prev) => Math.min(60, prev + 10));
      } else if (playingId === 'video2') {
        setV2((prev) => Math.min(60, prev + 10));
      } else if (playingId === 'seminar') {
        setSem((prev) => Math.min(60, prev + 10));
      }
    }, 10000);
    return () => window.clearInterval(timer);
  }, [playingId]);

  const handleCheckAnswer = async (mod: AwarenessModule) => {
    const picked = selectedQuiz[mod.id];
    if (picked === undefined) {
      setQuizFeedback((p) => ({ ...p, [mod.id]: 'Select an answer first.' }));
      return;
    }
    if (picked === mod.correctIndex) {
      setQuizFeedback((p) => ({
        ...p,
        [mod.id]: 'Correct! Module marked 100% complete.',
      }));
      await bumpProgress(mod.id, 100);
    } else {
      setQuizFeedback((p) => ({
        ...p,
        [mod.id]: 'Not quite—review the takeaways above and try again.',
      }));
    }
  };

  return (
    <div className="min-h-screen w-full px-4 sm:px-6 lg:px-10 py-6 flex flex-col">
      <header className="max-w-6xl w-full mx-auto flex items-center justify-between gap-8 pb-6">
        <span className="font-display text-xl font-bold tracking-tight text-white whitespace-nowrap shrink-0">
          ShellMate
        </span>
        <nav className="hidden md:flex items-center gap-6 text-sm text-sky-200/80">
          <span className="whitespace-nowrap shrink-0">1. Register</span>
          <span className="text-sky-200/40" aria-hidden="true">/</span>
          <span className="whitespace-nowrap shrink-0">2. Login</span>
          <span className="text-sky-200/40" aria-hidden="true">/</span>
          <span className="text-white font-semibold whitespace-nowrap shrink-0">3. Awareness</span>
          <span className="text-sky-200/40" aria-hidden="true">/</span>
          <span className={unlocked ? 'text-teal-300 font-semibold whitespace-nowrap shrink-0' : 'whitespace-nowrap shrink-0'}>
            4. Home
          </span>
        </nav>
        <button
          type="button"
          onClick={onSignOut}
          className="px-4 py-2 rounded-xl border border-sky-200/25 text-sky-100 text-sm font-medium hover:bg-sky-400/10 transition-colors whitespace-nowrap shrink-0"
        >
          Sign Out
        </button>
      </header>

      <main className="max-w-6xl w-full mx-auto flex-1 space-y-6 pb-12">
        {/* Top Progress Gate */}
        <section className="glass-panel-strong rounded-3xl p-6 sm:p-7 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-3 flex-1">
            <div className="flex flex-wrap items-center gap-2 text-xs text-sky-300">
              <span>Mental Health Foundations</span>
              <span aria-hidden="true">·</span>
              <span>2 Videos + 1 Seminar</span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">75% required to unlock Home</span>
            </div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-white">
              Welcome, {profile.fullName.split(' ')[0]}. Let&apos;s build your calm toolkit.
            </h1>
            <div className="space-y-2 max-w-xl">
              <div className="flex items-center justify-between text-sm">
                <span className="text-sky-100/85">Overall Awareness Progress</span>
                <span className="font-mono font-semibold tabular-nums text-white">
                  {overall}% {saving ? '· Saving...' : ''}
                </span>
              </div>
              <div className="h-3 rounded-full bg-slate-900/80 border border-sky-200/15 overflow-hidden relative">
                <div
                  className="h-full rounded-full transition-transform duration-300 origin-left bg-gradient-to-r from-sky-400 to-teal-300"
                  style={{ width: `${Math.max(2, overall)}%` }}
                />
                {/* 75% gate marker */}
                <div
                  className="absolute top-0 bottom-0 w-0.5 bg-amber-300/90"
                  style={{ left: '75%' }}
                  title="75% unlock threshold"
                />
              </div>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4 shrink-0">
            <AvishMascot
              size="md"
              animation={unlocked ? 'swim' : 'float'}
              message={
                unlocked
                  ? 'You unlocked ShellMate Home! Ready to chat and take your recommended test?'
                  : 'Complete the videos and seminar checkpoints below to reach 75%.'
              }
            />
            <button
              type="button"
              disabled={!unlocked}
              onClick={onEnterHome}
              className={`inline-flex items-center gap-2 px-5 py-3 rounded-xl font-semibold text-sm transition-colors whitespace-nowrap shrink-0 ${
                unlocked
                  ? 'bg-teal-300 hover:bg-teal-200 text-slate-950'
                  : 'bg-slate-800/80 text-sky-200/50 border border-sky-200/15 cursor-not-allowed'
              }`}
            >
              {unlocked ? <Unlock className="w-4 h-4" /> : <Lock className="w-4 h-4" />}
              {unlocked ? 'Enter Home Page' : 'Unlock at 75%'}
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </section>

        {/* Module selector tabs */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {AWARENESS_MODULES.map((mod) => {
            const pct = getModuleProgress(mod.id);
            const active = mod.id === activeId;
            return (
              <button
                key={mod.id}
                type="button"
                onClick={() => setActiveId(mod.id)}
                className={`text-left rounded-2xl p-5 transition-colors border ${
                  active
                    ? 'glass-panel-strong border-sky-300/55'
                    : 'glass-panel border-sky-200/15 hover:border-sky-200/35'
                }`}
              >
                <div className="flex items-center justify-between text-xs text-sky-300 mb-2">
                  <span>{mod.type} · {mod.duration}</span>
                  <span className="font-mono tabular-nums font-semibold text-white">{pct}%</span>
                </div>
                <p className="font-display text-base font-semibold text-white leading-snug">
                  {mod.title}
                </p>
                <p className="text-xs text-sky-200/70 mt-1">{mod.source}</p>
                <div className="mt-3 h-1.5 rounded-full bg-slate-900/70 overflow-hidden">
                  <div
                    className={`h-full rounded-full ${pct >= 100 ? 'bg-teal-300' : 'bg-sky-400'}`}
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </button>
            );
          })}
        </div>

        {/* Active Video / Seminar Player & Checkpoint */}
        <section className="glass-panel-strong rounded-3xl p-6 sm:p-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-7 space-y-4">
            <div className="aspect-video w-full rounded-2xl overflow-hidden bg-slate-950 border border-sky-200/15 relative">
              <iframe
                key={activeModule.youtubeId}
                title={activeModule.title}
                src={`https://www.youtube.com/embed/${activeModule.youtubeId}?rel=0`}
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
                onLoad={() => setPlayingId(activeModule.id)}
                className="w-full h-full"
              />
            </div>
            <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-sky-200/80">
              <span>{activeModule.source} · {activeModule.duration}</span>
              <a
                href={activeModule.watchUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 text-sky-300 hover:text-white underline-offset-4 hover:underline"
              >
                Open on YouTube <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => void bumpProgress(activeModule.id, 50)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-sky-500/20 border border-sky-300/35 text-sky-100 text-xs font-medium hover:bg-sky-500/30 transition-colors"
              >
                <Play className="w-3.5 h-3.5" />
                Mark Watched Halfway (50%)
              </button>
              <button
                type="button"
                onClick={() => void bumpProgress(activeModule.id, 100)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-teal-400/20 border border-teal-300/40 text-teal-100 text-xs font-medium hover:bg-teal-400/30 transition-colors"
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                Mark Module Complete (100%)
              </button>
            </div>
          </div>

          <div className="lg:col-span-5 space-y-5">
            <div>
              <p className="text-xs font-medium text-sky-300">{activeModule.type}</p>
              <h2 className="font-display text-2xl font-semibold text-white mt-1">
                {activeModule.title}
              </h2>
              <p className="text-sm text-sky-100/80 leading-relaxed mt-2">{activeModule.summary}</p>
            </div>

            <div className="border-t border-sky-200/15 pt-4 space-y-2">
              <h3 className="text-xs font-semibold text-sky-200">Key Takeaways</h3>
              <ul className="space-y-2 text-sm text-sky-100/85">
                {activeModule.takeaways.map((tip) => (
                  <li key={tip} className="leading-relaxed">
                    · {tip}
                  </li>
                ))}
              </ul>
            </div>

            <div className="border-t border-sky-200/15 pt-4 space-y-3">
              <h3 className="text-sm font-semibold text-white">Quick Check to Earn 100%</h3>
              <p className="text-xs text-sky-100/80">{activeModule.checkpointQuestion}</p>
              <div className="space-y-2">
                {activeModule.checkpointOptions.map((opt, idx) => {
                  const chosen = selectedQuiz[activeModule.id] === idx;
                  return (
                    <button
                      key={opt}
                      type="button"
                      onClick={() =>
                        setSelectedQuiz((p) => ({ ...p, [activeModule.id]: idx }))
                      }
                      className={`w-full text-left px-3.5 py-2.5 rounded-xl text-xs leading-relaxed border transition-colors ${
                        chosen
                          ? 'bg-sky-400/20 border-sky-300 text-white'
                          : 'bg-[#041930] border-sky-200/15 text-sky-100/80 hover:border-sky-200/35'
                      }`}
                    >
                      {opt}
                    </button>
                  );
                })}
              </div>
              {quizFeedback[activeModule.id] && (
                <p
                  className={`text-xs font-medium ${
                    quizFeedback[activeModule.id].startsWith('Correct')
                      ? 'text-teal-300'
                      : 'text-amber-300'
                  }`}
                >
                  {quizFeedback[activeModule.id]}
                </p>
              )}
              <button
                type="button"
                onClick={() => void handleCheckAnswer(activeModule)}
                className="px-4 py-2.5 rounded-xl bg-sky-400 hover:bg-sky-300 text-slate-950 font-semibold text-xs transition-colors"
              >
                Check Answer & Save Progress
              </button>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
};
