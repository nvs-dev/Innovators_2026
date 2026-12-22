import React, { useEffect, useRef, useState } from 'react';
import { Flame, Send, Sparkles } from 'lucide-react';
import { playBubblePop, playBurnWhoosh, playPearlChime } from '../lib/sound';
import { DailyCheckIn, STUDENT_STRESSORS, StudentProfile, formatTimeAgo } from '../types';
import { AvishMascot } from './AvishMascot';

interface StreakJournalViewProps {
  profile: StudentProfile;
  checkIns: DailyCheckIn[];
  onSaveCheckIn: (payload: {
    mood: number;
    stressLevel: number;
    energy: number;
    symptoms: string[];
    stressors: string[];
    note: string;
    avishReply: string;
  }) => Promise<void>;
  onRecordBurn: () => Promise<void>;
}

const SYMPTOMS = [
  'Headache',
  'Fatigue',
  'Racing Heart',
  'Poor Sleep',
  'Overwhelmed',
  'Low Appetite',
  'Lonely',
  'Brain Fog',
  'Muscle Tension',
  'Irritable',
];

function buildAvishReply(mood: number, stress: number, symptoms: string[]): string {
  if (stress >= 8 || mood <= 3) {
    return `I hear how heavy today feels (${symptoms.length ? symptoms.slice(0, 2).join(' & ') : 'high stress'}). Take one slow breath—in for 4, hold 4, out for 6. Want to burn off extra thoughts below or talk with a counsellor?`;
  }
  if (stress >= 5) {
    return `You showed up even on a choppy wave. Drink a glass of water, pause screens for 10 minutes tonight, and give yourself credit for checking in.`;
  }
  return `Loving the steadier tide today! Your streak just grew stronger—keep protecting your sleep and small moments of joy.`;
}

export const StreakJournalView: React.FC<StreakJournalViewProps> = ({
  profile,
  checkIns,
  onSaveCheckIn,
  onRecordBurn,
}) => {
  const [mood, setMood] = useState(6);
  const [stressLevel, setStressLevel] = useState(5);
  const [energy, setEnergy] = useState(6);
  const [symptoms, setSymptoms] = useState<string[]>([]);
  const [stressors, setStressors] = useState<string[]>(profile.primaryStressors.slice(0, 2));
  const [note, setNote] = useState('');
  const [saving, setSaving] = useState(false);
  const [checkInMessage, setCheckInMessage] = useState('');

  // Ephemeral burn-after-writing note (NEVER saved to Firestore or localStorage)
  const [burnText, setBurnText] = useState('');
  const [burning, setBurning] = useState(false);
  const [burnSuccess, setBurnSuccess] = useState('');
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const toggleSymptom = (s: string) => {
    setSymptoms((prev) => (prev.includes(s) ? prev.filter((i) => i !== s) : [...prev, s]));
  };

  const toggleStressor = (s: string) => {
    setStressors((prev) => (prev.includes(s) ? prev.filter((i) => i !== s) : [...prev, s]));
  };

  const handleCheckIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setCheckInMessage('');
    try {
      const reply = buildAvishReply(mood, stressLevel, symptoms);
      await onSaveCheckIn({
        mood,
        stressLevel,
        energy,
        symptoms: symptoms.slice(0, 12),
        stressors: stressors.slice(0, 6),
        note: note.trim().slice(0, 1000),
        avishReply: reply,
      });
      playPearlChime();
      setNote('');
      setSymptoms([]);
      setCheckInMessage('Check-in logged! +15 Tide Pearls awarded.');
    } finally {
      setSaving(false);
    }
  };

  // Fire & ember particle animation during burn ritual
  useEffect(() => {
    if (!burning || !canvasRef.current) return;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const w = (canvas.width = canvas.offsetWidth * 2);
    const h = (canvas.height = canvas.offsetHeight * 2);
    let rafId = 0;
    const embers = Array.from({ length: 85 }, () => ({
      x: Math.random() * w,
      y: h - Math.random() * h * 0.25,
      vx: (Math.random() - 0.5) * 4,
      vy: -(3 + Math.random() * 6),
      r: 3 + Math.random() * 6,
      life: 1,
      hue: 12 + Math.random() * 34,
    }));

    let frame = 0;
    const tick = () => {
      frame += 1;
      ctx.clearRect(0, 0, w, h);
      const waveY = h - (frame / 95) * (h * 1.15);
      const glow = ctx.createLinearGradient(0, waveY - 80, 0, h);
      glow.addColorStop(0, 'rgba(251,146,60,0)');
      glow.addColorStop(0.5, 'rgba(249,115,22,0.45)');
      glow.addColorStop(1, 'rgba(15,23,42,0.85)');
      ctx.fillStyle = glow;
      ctx.fillRect(0, Math.max(0, waveY - 80), w, h);

      embers.forEach((em) => {
        em.x += em.vx + Math.sin(frame * 0.1 + em.r) * 1.2;
        em.y += em.vy;
        em.life -= 0.014;
        if (em.life <= 0) {
          em.y = h;
          em.x = Math.random() * w;
          em.life = 0.85;
        }
        ctx.fillStyle = `hsla(${em.hue}, 96%, 60%, ${Math.max(0, em.life)})`;
        ctx.beginPath();
        ctx.arc(em.x, em.y, em.r, 0, Math.PI * 2);
        ctx.fill();
      });

      if (frame < 100) {
        rafId = window.requestAnimationFrame(tick);
      }
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [burning]);

  const handleBurnNote = async () => {
    if (!burnText.trim() || burning) return;
    setBurnSuccess('');
    setBurning(true);
    playBurnWhoosh();

    window.setTimeout(async () => {
      // Wipe note from memory immediately — never persisted anywhere
      setBurnText('');
      setBurning(false);
      await onRecordBurn();
      setBurnSuccess('Released to ash and erased completely. +10 Tide Pearls for letting go.');
      playBubblePop(2);
    }, 1700);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-white">
            Daily Chat Streak & Burn Journal
          </h2>
          <p className="text-sm text-sky-200/80 mt-1">
            Log symptoms with Shelly to build your streak, or release heavy thoughts in the private fire box.
          </p>
        </div>
        <div className="flex items-center gap-5 font-mono tabular-nums shrink-0">
          <div className="text-right">
            <p className="text-xs text-sky-300">Streak</p>
            <p className="text-2xl font-bold text-amber-300">{profile.streakCount} days</p>
          </div>
          <div className="text-right">
            <p className="text-xs text-sky-300">Burned</p>
            <p className="text-2xl font-bold text-orange-300">{profile.burnCount}</p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Daily Check-In Chat with Shelly */}
        <form
          onSubmit={handleCheckIn}
          className="lg:col-span-7 glass-panel-strong rounded-3xl p-6 space-y-5"
        >
          <AvishMascot
            size="md"
            animation="float"
            accessory={profile.equippedAccessory}
            message="How did your mind and body feel today? Log your check-in below to keep your streak alive."
          />

          {checkInMessage && (
            <div className="px-4 py-2.5 rounded-xl bg-teal-400/15 border border-teal-300/35 text-teal-100 text-sm">
              {checkInMessage}
            </div>
          )}

          {/* Mood / Stress / Energy sliders */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <label className="space-y-2 text-xs text-sky-200">
              <div className="flex justify-between">
                <span>Mood</span>
                <span className="font-mono font-bold text-teal-300 tabular-nums">{mood}/10</span>
              </div>
              <input
                type="range"
                min={1}
                max={10}
                value={mood}
                onChange={(e) => setMood(Number(e.target.value))}
                className="w-full accent-teal-300"
              />
            </label>
            <label className="space-y-2 text-xs text-sky-200">
              <div className="flex justify-between">
                <span>Stress</span>
                <span className="font-mono font-bold text-sky-300 tabular-nums">{stressLevel}/10</span>
              </div>
              <input
                type="range"
                min={1}
                max={10}
                value={stressLevel}
                onChange={(e) => setStressLevel(Number(e.target.value))}
                className="w-full accent-sky-400"
              />
            </label>
            <label className="space-y-2 text-xs text-sky-200">
              <div className="flex justify-between">
                <span>Energy</span>
                <span className="font-mono font-bold text-amber-200 tabular-nums">{energy}/10</span>
              </div>
              <input
                type="range"
                min={1}
                max={10}
                value={energy}
                onChange={(e) => setEnergy(Number(e.target.value))}
                className="w-full accent-amber-300"
              />
            </label>
          </div>

          <div className="space-y-2">
            <p className="text-xs font-semibold text-sky-200">Symptoms Today</p>
            <div className="flex flex-wrap gap-2">
              {SYMPTOMS.map((sym) => {
                const active = symptoms.includes(sym);
                return (
                  <button
                    key={sym}
                    type="button"
                    onClick={() => toggleSymptom(sym)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                      active
                        ? 'bg-sky-400 text-slate-950 border-sky-300'
                        : 'bg-[#041930] border-sky-200/15 text-sky-100/80 hover:border-sky-200/35'
                    }`}
                  >
                    {sym}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-2">
            <p className="text-xs font-semibold text-sky-200">Main Pressure Source</p>
            <div className="flex flex-wrap gap-2">
              {STUDENT_STRESSORS.map((st) => {
                const active = stressors.includes(st);
                return (
                  <button
                    key={st}
                    type="button"
                    onClick={() => toggleStressor(st)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                      active
                        ? 'bg-teal-300 text-slate-950 border-teal-200'
                        : 'bg-[#041930] border-sky-200/15 text-sky-100/80 hover:border-sky-200/35'
                    }`}
                  >
                    {st}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-sky-200">
              Saved Daily Reflection (Optional)
            </label>
            <textarea
              rows={3}
              maxLength={1000}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Write a brief note about today's main feeling or small win..."
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#041930] border border-sky-200/20 text-white placeholder:text-sky-200/35 text-sm focus:outline-none focus:border-sky-400 resize-none"
            />
          </div>

          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-sky-400 hover:bg-sky-300 disabled:opacity-60 text-slate-950 font-semibold text-sm transition-colors"
          >
            <Send className="w-4 h-4" />
            {saving ? 'Logging...' : 'Log Daily Check-In (+15 Pearls)'}
          </button>
        </form>

        {/* Right: Burn After Writing Box */}
        <div className="lg:col-span-5 space-y-5">
          <div className="glass-panel-strong rounded-3xl p-6 space-y-4 border border-orange-300/25">
            <div>
              <p className="text-xs text-orange-300 font-medium inline-flex items-center gap-1.5">
                <Flame className="w-3.5 h-3.5" /> Private & Ephemeral Ritual
              </p>
              <h3 className="font-display text-xl font-bold text-white mt-1">
                Burn After Writing
              </h3>
              <p className="text-xs text-sky-100/75 leading-relaxed mt-1">
                Vent whatever is heavy right now. This text is <strong>never saved</strong> to any server or database—watch it turn to ash and disappear.
              </p>
            </div>

            <div className="relative rounded-2xl overflow-hidden">
              <textarea
                rows={6}
                disabled={burning}
                value={burnText}
                onChange={(e) => setBurnText(e.target.value)}
                placeholder="Write freely... exam panic, relationship hurt, family pressure, or anything you want to let go of today."
                className={`w-full px-4 py-3.5 rounded-2xl bg-[#101829] border border-orange-300/25 text-amber-50 placeholder:text-amber-100/30 text-sm leading-relaxed focus:outline-none focus:border-orange-300 resize-none transition-all duration-700 ${
                  burning ? 'opacity-20 scale-95 blur-[1px]' : 'opacity-100'
                }`}
              />
              {burning && (
                <canvas
                  ref={canvasRef}
                  className="absolute inset-0 w-full h-full pointer-events-none"
                />
              )}
            </div>

            {burnSuccess && (
              <p className="text-xs text-amber-200 font-medium inline-flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5" />
                {burnSuccess}
              </p>
            )}

            <button
              type="button"
              disabled={!burnText.trim() || burning}
              onClick={() => void handleBurnNote()}
              className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-gradient-to-r from-orange-400 to-amber-300 hover:from-orange-300 hover:to-amber-200 disabled:opacity-45 text-slate-950 font-semibold text-sm transition-colors"
            >
              <Flame className="w-4 h-4" />
              {burning ? 'Burning to Ash...' : 'Burn This Note Forever'}
            </button>
          </div>

          {/* Recent Chat Streak History */}
          <div className="glass-panel rounded-2xl p-5 space-y-3">
            <h3 className="text-sm font-semibold text-white">Recent Check-In History</h3>
            {checkIns.length === 0 ? (
              <p className="text-xs text-sky-200/70">Log your first daily check-in to start your chat streak with Shelly.</p>
            ) : (
              <div className="divide-y divide-sky-200/10 space-y-2 max-h-72 overflow-y-auto pr-1">
                {checkIns.slice(0, 6).map((c) => (
                  <div key={c.id} className="pt-2.5 first:pt-0 space-y-1.5 text-xs">
                    <div className="flex items-center justify-between text-sky-300 font-mono">
                      <span>{c.dateKey} · {formatTimeAgo(c.createdAt)}</span>
                      <span className="tabular-nums">Mood {c.mood} · Stress {c.stressLevel}</span>
                    </div>
                    {c.note && <p className="text-sky-50/90 leading-relaxed">{c.note}</p>}
                    <p className="text-teal-200/85 italic">Shelly: {c.avishReply}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
