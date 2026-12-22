import React, { useMemo } from 'react';
import {
  Activity,
  BellRing,
  CalendarHeart,
  ClipboardCheck,
  Flame,
  HeartPulse,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { AssessmentGameDef } from '../data/assessments';
import {
  AssessmentResult,
  CounsellorNotification,
  DailyCheckIn,
  HomeTab,
  RiskAlert,
  StudentProfile,
  WearableReading,
  formatTimeAgo,
} from '../types';
import { AvishMascot } from './AvishMascot';
import { ShellMateChatbot } from './ShellMateChatbot';

interface DashboardViewProps {
  profile: StudentProfile;
  assessments: AssessmentResult[];
  checkIns: DailyCheckIn[];
  wearables: WearableReading[];
  riskAlerts: RiskAlert[];
  counsellorNotifications: CounsellorNotification[];
  onNavigate: (tab: HomeTab) => void;
  onLaunchGame: (game: AssessmentGameDef) => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  profile,
  assessments,
  checkIns,
  wearables,
  riskAlerts,
  counsellorNotifications,
  onNavigate,
  onLaunchGame,
}) => {
  const latestClinical = assessments.find((a) => a.category === 'clinical');
  const latestWearable = wearables[0];

  const weeklyChartData = useMemo(() => {
    const days: { dateKey: string; label: string; stress: number | null; mood: number | null; bpm: number | null }[] = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const y = d.getFullYear();
      const m = String(d.getMonth() + 1).padStart(2, '0');
      const day = String(d.getDate()).padStart(2, '0');
      const key = `${y}-${m}-${day}`;
      const label = d.toLocaleDateString('en-US', { weekday: 'short' });

      const dayCheckIns = checkIns.filter((c) => c.dateKey === key);
      const dayAssessments = assessments.filter((a) => {
        if (!a.createdAt) return false;
        const ad = 'toDate' in a.createdAt ? a.createdAt.toDate() : a.createdAt;
        return ad.toISOString().slice(0, 10) === key;
      });
      const dayWearables = wearables.filter((w) => {
        if (!w.createdAt) return false;
        const wd = 'toDate' in w.createdAt ? w.createdAt.toDate() : w.createdAt;
        return wd.toISOString().slice(0, 10) === key;
      });

      const stressVals: number[] = [
        ...dayCheckIns.map((c) => c.stressLevel * 10),
        ...dayAssessments.map((a) => a.stressPercent),
      ];
      const stress = stressVals.length
        ? Math.round(stressVals.reduce((a, b) => a + b, 0) / stressVals.length)
        : null;
      const mood = dayCheckIns.length
        ? Math.round(
            (dayCheckIns.reduce((a, b) => a + b.mood, 0) / dayCheckIns.length) * 10,
          )
        : null;
      const bpm = dayWearables.length
        ? Math.round(dayWearables.reduce((a, b) => a + b.bpm, 0) / dayWearables.length)
        : null;

      days.push({ dateKey: key, label, stress, mood, bpm });
    }
    return days;
  }, [assessments, checkIns, wearables]);

  const hasChartPoints = weeklyChartData.some((d) => d.stress !== null || d.mood !== null);

  return (
    <div className="space-y-6">
      {/* Welcome Banner with Avish */}
      <section className="glass-panel-strong rounded-3xl p-6 sm:p-8 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
        <div className="lg:col-span-8 space-y-3">
          <p className="text-xs text-sky-300">
            {profile.college} · {profile.department} · {profile.yearOfStudy}
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-white leading-tight">
            Good to see you, {profile.fullName.split(' ')[0]}.
          </h1>
          <p className="text-sm sm:text-base text-sky-100/80 max-w-2xl leading-relaxed">
            Your wellness hub tracks weekly stress waves, early-risk screening results, daily chat streaks,
            and resting heart rate—connecting you early with counsellors and loved ones whenever needed.
          </p>
          <div className="flex flex-wrap items-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => onNavigate('games')}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-sky-400 hover:bg-sky-300 text-slate-950 font-semibold text-sm transition-colors whitespace-nowrap shrink-0"
            >
              <ClipboardCheck className="w-4 h-4" />
              Browse All Tests
            </button>
            <button
              type="button"
              onClick={() => onNavigate('streak')}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl border border-sky-200/25 text-sky-100 hover:bg-sky-400/10 font-medium text-sm transition-colors whitespace-nowrap shrink-0"
            >
              <Flame className="w-4 h-4 text-amber-300" />
              Daily Check-In & Burn Note
            </button>
          </div>
        </div>
        <div className="lg:col-span-4 flex justify-start lg:justify-end">
          <AvishMascot
            size="lg"
            animation="float"
            accessory={profile.equippedAccessory}
            message={
              latestClinical?.alertTriggered
                ? 'I care about how you feel. Consider booking a calm counsellor meetup today.'
                : 'Chat with me below first—I will point you to the best test for today!'
            }
          />
        </div>
      </section>

      {/* Step 1: AI Guide Chatbot on Home Page */}
      <ShellMateChatbot profile={profile} onLaunchGame={onLaunchGame} />

      {/* 4-Column KPI Row */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="glass-panel rounded-2xl p-5 space-y-1.5">
          <p className="text-xs text-sky-300">Daily Chat Streak</p>
          <p className="font-mono text-3xl font-bold tabular-nums text-white flex items-center gap-2">
            <Flame className="w-6 h-6 text-amber-300" />
            {profile.streakCount}
          </p>
          <p className="text-xs text-sky-200/70">
            {profile.burnCount} notes released by fire
          </p>
        </div>

        <div className="glass-panel rounded-2xl p-5 space-y-1.5">
          <p className="text-xs text-sky-300">Tests Completed</p>
          <p className="font-mono text-3xl font-bold tabular-nums text-amber-200 flex items-center gap-2">
            <Sparkles className="w-6 h-6" />
            {assessments.length}
          </p>
          <p className="text-xs text-sky-200/70 tabular-nums">
            18 validated screenings available
          </p>
        </div>

        <div className="glass-panel rounded-2xl p-5 space-y-1.5">
          <p className="text-xs text-sky-300">Latest Risk Status</p>
          <p className="font-display text-xl font-bold text-white flex items-center gap-2 pt-1">
            {latestClinical?.alertTriggered ? (
              <ShieldAlert className="w-5 h-5 text-rose-300 shrink-0" />
            ) : (
              <ShieldCheck className="w-5 h-5 text-teal-300 shrink-0" />
            )}
            <span className="truncate">
              {latestClinical ? latestClinical.severityLabel : 'No test yet'}
            </span>
          </p>
          <p className="text-xs text-sky-200/70">
            {latestClinical ? `${latestClinical.testCode} · ${formatTimeAgo(latestClinical.createdAt)}` : 'Play PHQ-4 or PHQ-9'}
          </p>
        </div>

        <div className="glass-panel rounded-2xl p-5 space-y-1.5">
          <p className="text-xs text-sky-300">Resting Heart Rate</p>
          <p className="font-mono text-3xl font-bold tabular-nums text-white flex items-center gap-2">
            <HeartPulse className="w-6 h-6 text-rose-300" />
            {latestWearable ? `${latestWearable.bpm}` : '--'}
            {latestWearable && <span className="text-sm font-normal text-sky-200/70">BPM</span>}
          </p>
          <p className="text-xs text-sky-200/70 truncate">
            {latestWearable ? `${latestWearable.deviceName}` : 'Pair wearable or tap pulse'}
          </p>
        </div>
      </section>

      {/* Weekly Stress Levels Chart + Quick Links */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <div className="lg:col-span-8 glass-panel-strong rounded-3xl p-6 flex flex-col justify-between">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-5">
            <div>
              <h2 className="font-display text-xl font-semibold text-white">
                Weekly Stress & Mood Levels
              </h2>
              <p className="text-xs text-sky-200/75 mt-0.5">
                Combined 7-day trend from your interactive game scores and daily check-ins (0–100%).
              </p>
            </div>
            <div className="flex items-center gap-4 text-xs text-sky-200/80">
              <span className="inline-flex items-center gap-1.5">
                <Activity className="w-3.5 h-3.5 text-sky-300" /> Stress
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-teal-300" /> Mood
              </span>
            </div>
          </div>

          {hasChartPoints ? (
            <div className="w-full h-64">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={weeklyChartData} margin={{ top: 10, right: 12, left: -16, bottom: 0 }}>
                  <defs>
                    <linearGradient id="stressGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#38bdf8" stopOpacity={0.45} />
                      <stop offset="95%" stopColor="#38bdf8" stopOpacity={0.02} />
                    </linearGradient>
                    <linearGradient id="moodGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#2dd4bf" stopOpacity={0.38} />
                      <stop offset="95%" stopColor="#2dd4bf" stopOpacity={0.02} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid stroke="rgba(186,230,253,0.1)" strokeDasharray="3 3" />
                  <XAxis dataKey="label" stroke="#bae6fd" fontSize={12} tickLine={false} axisLine={false} />
                  <YAxis domain={[0, 100]} stroke="#bae6fd" fontSize={12} tickLine={false} axisLine={false} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#041a31',
                      border: '1px solid rgba(186,230,253,0.25)',
                      borderRadius: '12px',
                      color: '#f0f9ff',
                      fontSize: '12px',
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey="stress"
                    name="Stress %"
                    stroke="#38bdf8"
                    strokeWidth={2.5}
                    fillOpacity={1}
                    fill="url(#stressGrad)"
                    connectNulls
                  />
                  <Area
                    type="monotone"
                    dataKey="mood"
                    name="Mood %"
                    stroke="#2dd4bf"
                    strokeWidth={2.5}
                    fillOpacity={1}
                    fill="url(#moodGrad)"
                    connectNulls
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className="h-64 rounded-2xl border border-dashed border-sky-200/20 flex flex-col items-center justify-center text-center p-6 space-y-3">
              <Activity className="w-8 h-8 text-sky-300/70" />
              <div className="space-y-1">
                <p className="text-sm font-semibold text-white">Your weekly chart starts with one check-in</p>
                <p className="text-xs text-sky-200/75 max-w-sm">
                  Take a quick test (like PHQ-4, PTQ, or HIT-6) or log your daily mood to populate your live stress graph.
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('games')}
                className="px-4 py-2 rounded-xl bg-sky-400 hover:bg-sky-300 text-slate-950 font-semibold text-xs transition-colors"
              >
                Take First Test
              </button>
            </div>
          )}
        </div>

        {/* Right column: Care Hub & Recent History */}
        <div className="lg:col-span-4 flex flex-col gap-4">
          <button
            type="button"
            onClick={() => onNavigate('meetups')}
            className="glass-panel rounded-2xl p-5 text-left hover:border-sky-300/45 transition-colors space-y-2"
          >
            <div className="flex items-center gap-2 text-teal-300 text-xs font-medium">
              <CalendarHeart className="w-4 h-4" />
              Counsellor & Parent Meetup
            </div>
            <p className="font-display text-lg font-semibold text-white">
              Plan a calm support conversation
            </p>
            <p className="text-xs text-sky-100/75 leading-relaxed">
              Book a session with your campus counsellor, optionally inviting parents to discuss academic or financial pressure.
            </p>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('wearable')}
            className="glass-panel rounded-2xl p-5 text-left hover:border-sky-300/45 transition-colors space-y-2"
          >
            <div className="flex items-center gap-2 text-sky-300 text-xs font-medium">
              <HeartPulse className="w-4 h-4" />
              Wearable Pairing
            </div>
            <p className="font-display text-lg font-semibold text-white">
              Sync live BPM & sleep cues
            </p>
            <p className="text-xs text-sky-100/75 leading-relaxed">
              Connect a Bluetooth heart-rate monitor, use the 60-second pulse tap tool, or log Apple Watch / Fitbit metrics.
            </p>
          </button>

          <div className="glass-panel rounded-2xl p-5 flex-1 space-y-3">
            <h3 className="text-sm font-semibold text-white">Recent Activity</h3>
            {assessments.length === 0 && riskAlerts.length === 0 ? (
              <p className="text-xs text-sky-200/70">No completed screenings yet.</p>
            ) : (
              <div className="divide-y divide-sky-200/10 text-xs">
                {assessments.slice(0, 4).map((a) => (
                  <div key={a.id} className="py-2 flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <p className="font-medium text-sky-50 truncate">{a.testCode} · {a.severityLabel}</p>
                      <p className="text-sky-200/65">{formatTimeAgo(a.createdAt)}</p>
                    </div>
                    <span className="font-mono tabular-nums text-sky-200 shrink-0">
                      {a.score}/{a.maxScore}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Counsellor Notification History */}
      {counsellorNotifications.length > 0 && (
        <section className="glass-panel rounded-2xl p-6 space-y-3">
          <div className="flex items-center gap-2">
            <BellRing className="w-5 h-5 text-amber-200" />
            <h2 className="font-display text-lg font-semibold text-white">
              Campus Counsellor Notifications
            </h2>
          </div>
          <div className="divide-y divide-sky-200/10 text-sm">
            {counsellorNotifications.slice(0, 5).map((cn) => (
              <div key={cn.id} className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div className="space-y-0.5">
                  <p className="text-white font-medium">
                    {cn.testCode} · {cn.severityLabel} (Score {cn.score}/{cn.maxScore})
                  </p>
                  <p className="text-xs text-sky-200/75">
                    {cn.counsellorNote
                      ? `Counsellor note: ${cn.counsellorNote}`
                      : 'Private screening summary sent for early supportive follow-up.'}
                  </p>
                </div>
                <span className="text-xs font-mono text-sky-200/80 shrink-0">
                  {cn.status === 'followed_up'
                    ? 'Followed Up'
                    : cn.status === 'acknowledged'
                      ? 'Acknowledged'
                      : 'Sent'}{' '}
                  · {formatTimeAgo(cn.createdAt)}
                </span>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Early Risk Alerts Log (shown only when alerts exist) */}
      {riskAlerts.length > 0 && (
        <section className="glass-panel rounded-2xl p-6 space-y-3">
          <div className="flex items-center gap-2">
            <ShieldAlert className="w-5 h-5 text-rose-300" />
            <h2 className="font-display text-lg font-semibold text-white">
              Early Risk Alert Dispatch History
            </h2>
          </div>
          <div className="divide-y divide-sky-200/10 text-sm">
            {riskAlerts.slice(0, 5).map((al) => (
              <div key={al.id} className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div className="space-y-0.5">
                  <p className="text-white font-medium">
                    {al.testCode} · {al.severityLabel} (Score {al.score})
                  </p>
                  <p className="text-xs text-sky-200/75">
                    Notified: {al.contact1Name} ({al.contact1Phone}) & {al.contact2Name} ({al.contact2Phone})
                  </p>
                </div>
                <span className="text-xs font-mono text-sky-200/70 shrink-0">
                  {al.deliveryChannel === 'sms_and_log' ? 'SMS Sent' : 'Logged (SMS Ready)'} · {formatTimeAgo(al.createdAt)}
                </span>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
};
