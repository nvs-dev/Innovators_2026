import React, { useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BellRing,
  CalendarHeart,
  CheckCircle2,
  ClipboardCheck,
  PhoneCall,
  RotateCcw,
  ShieldAlert,
  X,
} from 'lucide-react';
import { AssessmentDef, ScoreEvaluation } from '../data/assessments';
import { CounsellorDeliveryChannel, StudentProfile } from '../types';
import { AvishMascot } from './AvishMascot';

interface GamePlayerModalProps {
  game: AssessmentDef;
  profile: StudentProfile;
  onClose: () => void;
  onSaveResult: (
    test: AssessmentDef,
    evaluation: ScoreEvaluation,
    pearlsEarned: number,
  ) => Promise<{
    alertChannel?: 'sms_and_log' | 'logged_pending_sms';
    messagePreview?: string;
    counsellorNotified?: boolean;
    counsellorChannel?: CounsellorDeliveryChannel;
  }>;
  onOpenMeetup: () => void;
}

type TestStage = 'INTRO' | 'QUESTIONS' | 'RESULT';

export const GamePlayerModal: React.FC<GamePlayerModalProps> = ({
  game: test,
  profile,
  onClose,
  onSaveResult,
  onOpenMeetup,
}) => {
  const [stage, setStage] = useState<TestStage>('INTRO');
  const [qIndex, setQIndex] = useState(0);
  const [answers, setAnswers] = useState<Array<number | null>>(
    () => Array(test.questions.length).fill(null),
  );
  const [evaluation, setEvaluation] = useState<ScoreEvaluation | null>(null);
  const [alertStatus, setAlertStatus] = useState<{
    channel?: 'sms_and_log' | 'logged_pending_sms';
    messagePreview?: string;
    counsellorNotified?: boolean;
    counsellorChannel?: CounsellorDeliveryChannel;
  } | null>(null);
  const [saving, setSaving] = useState(false);

  const currentQuestion = test.questions[qIndex];
  const selectedVal = answers[qIndex];
  const totalQuestions = test.questions.length;
  const answeredCount = answers.filter((v) => v !== null).length;
  const progressPct =
    stage === 'RESULT'
      ? 100
      : Math.round(((qIndex + (selectedVal !== null ? 1 : 0)) / totalQuestions) * 100);

  const startTest = () => {
    setAnswers(Array(totalQuestions).fill(null));
    setQIndex(0);
    setEvaluation(null);
    setAlertStatus(null);
    setStage('QUESTIONS');
  };

  const selectOption = (value: number) => {
    setAnswers((prev) => {
      const next = [...prev];
      next[qIndex] = value;
      return next;
    });
  };

  const handleNext = async () => {
    if (selectedVal === null) return;
    if (qIndex + 1 < totalQuestions) {
      setQIndex(qIndex + 1);
      return;
    }

    const finalValues = answers.map((v) => v ?? 0);
    const result = test.evaluate(finalValues);
    setEvaluation(result);
    setStage('RESULT');
    setSaving(true);
    try {
      const saved = await onSaveResult(test, result, test.pearlsReward);
      if (saved.alertChannel || saved.counsellorNotified) {
        setAlertStatus({
          channel: saved.alertChannel,
          messagePreview: saved.messagePreview,
          counsellorNotified: saved.counsellorNotified,
          counsellorChannel: saved.counsellorChannel,
        });
      }
    } finally {
      setSaving(false);
    }
  };

  const handlePrevious = () => {
    if (qIndex > 0) setQIndex(qIndex - 1);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-slate-950/75 backdrop-blur-md"
      role="dialog"
      aria-modal="true"
      aria-label={test.title}
    >
      <div className="glass-panel-strong w-full max-w-2xl max-h-[92vh] overflow-y-auto rounded-3xl border border-sky-200/25 shadow-2xl animate-pop-in">
        {/* Header */}
        <div className="flex items-center justify-between gap-4 px-6 py-4 border-b border-sky-200/15">
          <div className="flex items-center gap-3 min-w-0">
            <AvishMascot size="sm" animation="still" accessory={profile.equippedAccessory} />
            <div className="min-w-0">
              <p className="text-xs font-mono text-sky-300 truncate">
                {test.code} · {test.focus}
              </p>
              <h2 className="font-display text-lg font-bold text-white truncate">
                {test.title}
              </h2>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close test"
            className="p-2 rounded-xl border border-sky-200/20 text-sky-100 hover:bg-sky-400/10 transition-colors shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Progress Bar */}
        {stage === 'QUESTIONS' && (
          <div className="px-6 pt-4 space-y-1.5">
            <div className="flex items-center justify-between text-xs text-sky-200/80 font-mono tabular-nums">
              <span>
                Question {qIndex + 1} of {totalQuestions}
              </span>
              <span>{answeredCount}/{totalQuestions} answered</span>
            </div>
            <div className="h-2 rounded-full bg-slate-900/80 overflow-hidden">
              <div
                className="h-full rounded-full bg-gradient-to-r from-sky-400 to-teal-300 transition-all duration-200"
                style={{ width: `${Math.max(4, progressPct)}%` }}
              />
            </div>
          </div>
        )}

        {/* Body */}
        <div className="p-6 space-y-6">
          {stage === 'INTRO' && (
            <div className="space-y-5">
              <div className="space-y-2">
                <div className="flex flex-wrap items-center gap-2 text-xs text-sky-300">
                  <span>{test.category === 'clinical' ? 'Screening Questionnaire' : 'Personality & Wellbeing Test'}</span>
                  <span aria-hidden="true">·</span>
                  <span>{totalQuestions} questions</span>
                  <span aria-hidden="true">·</span>
                  <span>{test.duration}</span>
                </div>
                <p className="text-sm sm:text-base text-sky-100/85 leading-relaxed">
                  {test.description}
                </p>
              </div>

              <div className="rounded-2xl p-4 bg-[#041930]/80 border border-sky-200/15 space-y-1.5 text-xs text-sky-200/80 leading-relaxed">
                <p className="font-semibold text-white">Before you start</p>
                <p>
                  Answer based on how you have genuinely felt recently. Screening scales identify early patterns so you can seek support sooner—they are not a formal medical diagnosis.
                </p>
                {test.category === 'clinical' && (
                  <p>
                    Moderate to high scores automatically notify your campus counsellor for early follow-up. Elevated or high risk scores also notify your two registered emergency contacts and display 24/7 helplines.
                  </p>
                )}
              </div>

              <div className="flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2.5 rounded-xl border border-sky-200/20 text-sky-100 text-sm font-medium hover:bg-sky-400/10 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={startTest}
                  className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-sky-400 hover:bg-sky-300 text-slate-950 font-semibold text-sm transition-colors"
                >
                  <ClipboardCheck className="w-4 h-4" />
                  Begin Test
                </button>
              </div>
            </div>
          )}

          {stage === 'QUESTIONS' && currentQuestion && (
            <div className="space-y-5">
              <div className="space-y-1.5">
                <p className="text-xs text-sky-300">{currentQuestion.hint}</p>
                <h3 className="font-display text-xl font-semibold text-white leading-snug">
                  {currentQuestion.prompt}
                </h3>
              </div>

              <div className="space-y-2.5" role="radiogroup" aria-label={currentQuestion.prompt}>
                {currentQuestion.options.map((opt) => {
                  const active = selectedVal === opt.value;
                  return (
                    <button
                      key={opt.label}
                      type="button"
                      role="radio"
                      aria-checked={active}
                      onClick={() => selectOption(opt.value)}
                      className={`w-full flex items-center justify-between gap-3 px-4 py-3.5 rounded-2xl text-left border transition-colors ${
                        active
                          ? 'bg-sky-400/20 border-sky-300 text-white'
                          : 'bg-[#041930]/85 border-sky-200/15 hover:border-sky-300/45 text-sky-100'
                      }`}
                    >
                      <span className="text-sm font-medium">{opt.label}</span>
                      <span
                        className={`w-5 h-5 rounded-full border-2 flex items-center justify-center shrink-0 ${
                          active ? 'border-sky-300 bg-sky-300' : 'border-sky-200/40'
                        }`}
                      >
                        {active && <span className="w-2 h-2 rounded-full bg-slate-950" />}
                      </span>
                    </button>
                  );
                })}
              </div>

              <div className="flex items-center justify-between gap-3 pt-2 border-t border-sky-200/15">
                <button
                  type="button"
                  disabled={qIndex === 0}
                  onClick={handlePrevious}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-sky-200/20 text-sky-100 text-sm font-medium hover:bg-sky-400/10 disabled:opacity-35 transition-colors"
                >
                  <ArrowLeft className="w-4 h-4" />
                  Previous
                </button>
                <button
                  type="button"
                  disabled={selectedVal === null}
                  onClick={() => void handleNext()}
                  className="inline-flex items-center gap-1.5 px-6 py-2.5 rounded-xl bg-sky-400 hover:bg-sky-300 disabled:opacity-40 text-slate-950 font-semibold text-sm transition-colors"
                >
                  {qIndex + 1 === totalQuestions ? 'Submit & View Result' : 'Next'}
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}

          {stage === 'RESULT' && evaluation && (
            <div className="space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-sky-200/15 pb-4">
                <div>
                  <p className="text-xs text-teal-300 flex items-center gap-1.5">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    {test.code} Completed {saving ? '· Saving...' : '· Saved securely'}
                  </p>
                  <h3 className="font-display text-2xl font-bold text-white mt-1">
                    {evaluation.severityLabel}
                  </h3>
                </div>
                <div className="font-mono tabular-nums text-right">
                  <p className="text-[11px] text-sky-300">Score</p>
                  <p className="text-2xl font-bold text-white">
                    {test.code === 'TIPI'
                      ? `${(evaluation.score / 10).toFixed(1)} / 7.0`
                      : `${evaluation.score} / ${evaluation.maxScore}`}
                  </p>
                </div>
              </div>

              <p className="text-sm text-sky-100/85 leading-relaxed">{evaluation.summary}</p>

              {/* Big Five TIPI trait breakdown */}
              {evaluation.bigFive && evaluation.bigFive.length > 0 && (
                <div className="rounded-2xl p-4 bg-[#041930]/85 border border-sky-200/15 space-y-3">
                  <div className="flex items-center justify-between text-xs text-sky-300">
                    <span className="font-semibold">Rough Big Five Estimate (TIPI)</span>
                    <span className="font-mono">Scale 1.0 – 7.0</span>
                  </div>
                  <div className="space-y-2.5">
                    {evaluation.bigFive.map((item) => (
                      <div key={item.trait} className="space-y-1">
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-medium text-white">{item.trait}</span>
                          <span className="font-mono tabular-nums text-sky-200">
                            {item.score.toFixed(1)} / 7.0
                          </span>
                        </div>
                        <div className="h-2 rounded-full bg-slate-900 overflow-hidden">
                          <div
                            className="h-full rounded-full bg-gradient-to-r from-sky-400 to-teal-300"
                            style={{ width: `${Math.round((item.score / 7) * 100)}%` }}
                          />
                        </div>
                        <p className="text-[11px] text-sky-200/75">{item.description}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Counsellor Notification Banner (Moderate, Elevated, or High clinical score) */}
              {test.category === 'clinical' &&
                ['moderate', 'elevated', 'high'].includes(evaluation.severity) && (
                  <div className="rounded-2xl p-4 bg-amber-400/10 border border-amber-300/35 flex items-start gap-3">
                    <BellRing className="w-5 h-5 text-amber-200 shrink-0 mt-0.5" />
                    <div className="space-y-1">
                      <h4 className="font-display text-sm font-semibold text-white">
                        Campus Counsellor Notified
                      </h4>
                      <p className="text-xs text-amber-50/90 leading-relaxed">
                        Because your {test.code} result is in the{' '}
                        <strong>{evaluation.severityLabel}</strong> range, a private screening summary was sent to the campus counsellor so they can check in warmly.{' '}
                        {saving
                          ? 'Sending notification...'
                          : alertStatus?.counsellorChannel === 'sms_email_and_inbox'
                            ? 'Delivered to Counsellor Care Inbox, SMS, and Email.'
                            : alertStatus?.counsellorChannel === 'sms_and_inbox'
                              ? 'Delivered to Counsellor Care Inbox and SMS.'
                              : alertStatus?.counsellorChannel === 'email_and_inbox'
                                ? 'Delivered to Counsellor Care Inbox and Email.'
                                : 'Saved directly to the Counsellor Care Inbox.'}
                      </p>
                    </div>
                  </div>
                )}

              {/* Early Risk Alert Banner + Real Helplines */}
              {evaluation.alertTriggered && (
                <div className="rounded-2xl p-5 bg-rose-500/15 border border-rose-300/40 space-y-3">
                  <div className="flex items-start gap-3">
                    <ShieldAlert className="w-5 h-5 text-rose-300 shrink-0 mt-0.5" />
                    <div className="space-y-1">
                      <h4 className="font-display text-base font-semibold text-white">
                        Early Risk Indicator Triggered — Support Is Available
                      </h4>
                      <p className="text-xs text-rose-100/90 leading-relaxed">
                        Alert recorded for your two emergency contacts:{' '}
                        <strong>{profile.contact1Name}</strong> ({profile.contact1Phone}) and{' '}
                        <strong>{profile.contact2Name}</strong> ({profile.contact2Phone}).
                        {alertStatus?.channel === 'sms_and_log'
                          ? ' Live SMS sent successfully.'
                          : ' Alert saved securely to your care log (SMS gateway awaiting credentials).'}
                      </p>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-4 pt-1 text-xs text-rose-50 font-mono">
                    <span className="inline-flex items-center gap-1.5">
                      <PhoneCall className="w-3.5 h-3.5" />
                      Tele-MANAS: 14416 (24/7)
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <PhoneCall className="w-3.5 h-3.5" />
                      iCall: 9152987821
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <PhoneCall className="w-3.5 h-3.5" />
                      Lifeline: 988
                    </span>
                  </div>
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                <button
                  type="button"
                  onClick={startTest}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-sky-200/25 text-sky-100 text-sm font-medium hover:bg-sky-400/10 transition-colors"
                >
                  <RotateCcw className="w-4 h-4" />
                  Retake Test
                </button>
                <div className="flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenMeetup();
                    }}
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-teal-300/20 border border-teal-300/40 text-teal-100 text-sm font-medium hover:bg-teal-300/30 transition-colors"
                  >
                    <CalendarHeart className="w-4 h-4" />
                    Book Counsellor Meetup
                  </button>
                  <button
                    type="button"
                    onClick={onClose}
                    className="px-5 py-2.5 rounded-xl bg-sky-400 hover:bg-sky-300 text-slate-950 text-sm font-semibold transition-colors"
                  >
                    Done
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
