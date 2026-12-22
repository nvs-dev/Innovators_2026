import React, { useRef, useState } from 'react';
import { ArrowRight, MessageCircle, PhoneCall, Send, ShieldAlert, Sparkles } from 'lucide-react';
import { ASSESSMENT_GAMES, AssessmentGameDef } from '../data/assessments';
import { playBubblePop } from '../lib/sound';
import { StudentProfile, TestCode } from '../types';
import { AvishMascot } from './AvishMascot';

interface RecommendedTest {
  code: TestCode;
  reason: string;
}

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  needsUrgentCare?: boolean;
  recommendedTests?: RecommendedTest[];
}

interface ShellMateChatbotProps {
  profile: StudentProfile;
  onLaunchGame: (game: AssessmentGameDef) => void;
  compact?: boolean;
}

const STARTER_PROMPTS = [
  "I can't stop overthinking at night",
  'I get frequent headaches or migraines',
  "I'm stressed about exams and placements",
  'I want my Big Five personality estimate',
  'Feeling family or financial pressure',
];

export const ShellMateChatbot: React.FC<ShellMateChatbotProps> = ({
  profile,
  onLaunchGame,
  compact = false,
}) => {
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome',
      role: 'assistant',
      text: `Hey ${profile.fullName.split(' ')[0]}! Before choosing a test, tell me how your week has felt. I'll suggest the most helpful screening—such as overthinking (PTQ), migraine impact (HIT-6), stress, anxiety, or the 10-item Big Five (TIPI).`,
      recommendedTests: [
        { code: 'PHQ-4', reason: 'Quick 1-minute check for mood and anxiety.' },
        { code: 'TIPI', reason: 'Short 10-item Big Five personality estimate.' },
      ],
    },
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const scrollRef = useRef<HTMLDivElement | null>(null);

  const sendMessage = async (rawText: string) => {
    const text = rawText.trim();
    if (!text || loading) return;

    setError('');
    playBubblePop(1);
    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      text,
    };
    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    setInput('');
    setLoading(true);

    window.setTimeout(() => {
      scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' });
    }, 50);

    try {
      const resp = await fetch('/api/chat/recommend', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          studentName: profile.fullName,
          primaryStressors: profile.primaryStressors,
          messages: nextHistory
            .slice(-10)
            .map((m) => ({ role: m.role, text: m.text.slice(0, 800) })),
        }),
      });

      const payload = (await resp.json()) as {
        reply?: string;
        needsUrgentCare?: boolean;
        recommendedTests?: RecommendedTest[];
        error?: string;
      };

      if (!resp.ok) {
        setError(payload.error || 'Shelly could not respond right now. Please try again.');
        return;
      }

      const replyMsg: ChatMessage = {
        id: `a-${Date.now()}`,
        role: 'assistant',
        text: payload.reply || 'Thanks for sharing with me. Here are the tests I recommend trying first.',
        needsUrgentCare: Boolean(payload.needsUrgentCare),
        recommendedTests: payload.recommendedTests || [],
      };
      setMessages((prev) => [...prev, replyMsg]);
      window.setTimeout(() => {
        scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' });
      }, 60);
    } catch {
      setError('Could not reach Shelly AI right now. Check your connection and try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleLaunchByCode = (code: TestCode) => {
    const found = ASSESSMENT_GAMES.find((g) => g.code === code);
    if (found) {
      playBubblePop(2);
      onLaunchGame(found);
    }
  };

  return (
    <section className="glass-panel-strong rounded-3xl p-5 sm:p-6 border border-sky-300/25 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-sky-200/15 pb-3.5">
        <div className="flex items-center gap-3">
          <AvishMascot
            size="sm"
            animation="float"
            accessory={profile.equippedAccessory}
          />
          <div>
            <p className="text-xs text-sky-300 font-medium inline-flex items-center gap-1.5">
              <MessageCircle className="w-3.5 h-3.5" />
              Step 1 · AI Guide Before Tests
            </p>
            <h2 className="font-display text-lg sm:text-xl font-bold text-white">
              Chat with Shelly
            </h2>
          </div>
        </div>
        <span className="text-xs text-sky-200/75">
          Recommends which test to take first
        </span>
      </div>

      {/* Message stream */}
      <div
        ref={scrollRef}
        className={`space-y-3.5 overflow-y-auto pr-1 ${compact ? 'max-h-64' : 'max-h-80'}`}
      >
        {messages.map((msg) => (
          <div
            key={msg.id}
            className={`flex flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'}`}
          >
            <div
              className={`max-w-[92%] sm:max-w-[82%] rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                msg.role === 'user'
                  ? 'bg-sky-400 text-slate-950 font-medium'
                  : 'bg-[#041930]/90 border border-sky-200/15 text-sky-50'
              }`}
            >
              <p>{msg.text}</p>

              {msg.needsUrgentCare && (
                <div className="mt-3 p-3 rounded-xl bg-rose-500/20 border border-rose-300/40 text-xs text-rose-100 space-y-1">
                  <p className="font-semibold flex items-center gap-1.5 text-white">
                    <ShieldAlert className="w-3.5 h-3.5 text-rose-300" />
                    24/7 Support Lines
                  </p>
                  <p className="font-mono flex flex-wrap gap-3">
                    <span className="inline-flex items-center gap-1">
                      <PhoneCall className="w-3 h-3" /> Tele-MANAS: 14416
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <PhoneCall className="w-3 h-3" /> iCall: 9152987821
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <PhoneCall className="w-3 h-3" /> Lifeline: 988
                    </span>
                  </p>
                </div>
              )}

              {msg.recommendedTests && msg.recommendedTests.length > 0 && (
                <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {msg.recommendedTests.map((rec) => {
                    const def = ASSESSMENT_GAMES.find((g) => g.code === rec.code);
                    if (!def) return null;
                    return (
                      <button
                        key={`${msg.id}-${rec.code}`}
                        type="button"
                        onClick={() => handleLaunchByCode(rec.code)}
                        className="text-left p-2.5 rounded-xl bg-sky-500/15 hover:bg-sky-400/25 border border-sky-300/30 transition-colors flex items-center justify-between gap-2 group"
                      >
                        <div className="min-w-0">
                          <p className="text-xs font-mono font-bold text-white flex items-center gap-1">
                            <Sparkles className="w-3 h-3 text-amber-200 shrink-0" />
                            {def.code} · {def.focus}
                          </p>
                          <p className="text-[11px] text-sky-100/80 line-clamp-2 mt-0.5">
                            {rec.reason}
                          </p>
                        </div>
                        <ArrowRight className="w-4 h-4 text-sky-300 shrink-0 transition-transform group-hover:translate-x-0.5" />
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        ))}

        {loading && (
          <div className="text-xs text-sky-300/90 px-2">Shelly is thinking...</div>
        )}
      </div>

      {/* Starter prompt chips */}
      <div className="flex flex-wrap gap-1.5">
        {STARTER_PROMPTS.map((chip) => (
          <button
            key={chip}
            type="button"
            disabled={loading}
            onClick={() => void sendMessage(chip)}
            className="px-2.5 py-1.5 rounded-lg bg-[#041930]/90 border border-sky-200/15 hover:border-sky-300/45 text-[11px] text-sky-100/85 hover:text-white transition-colors"
          >
            {chip}
          </button>
        ))}
      </div>

      {error && (
        <div className="flex items-start gap-2 px-3.5 py-2.5 rounded-xl bg-rose-500/15 border border-rose-400/35 text-rose-100 text-xs">
          <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5 text-rose-300" />
          <span>{error}</span>
        </div>
      )}

      {/* Input form */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void sendMessage(input);
        }}
        className="flex items-center gap-2"
      >
        <input
          type="text"
          maxLength={600}
          value={input}
          disabled={loading}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Tell Shelly how you're feeling (e.g. exam stress, poor sleep, curious about personality)..."
          className="flex-1 px-4 py-2.5 rounded-xl bg-[#041930] border border-sky-200/20 text-white placeholder:text-sky-200/40 text-sm focus:outline-none focus:border-sky-400"
        />
        <button
          type="submit"
          disabled={loading || !input.trim()}
          className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-sky-400 hover:bg-sky-300 disabled:opacity-45 text-slate-950 font-semibold text-sm transition-colors whitespace-nowrap shrink-0"
        >
          <Send className="w-4 h-4" />
          Send
        </button>
      </form>
    </section>
  );
};
