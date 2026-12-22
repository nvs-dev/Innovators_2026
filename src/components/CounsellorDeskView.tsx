import React, { useMemo, useState } from 'react';
import {
  BellRing,
  CheckCircle2,
  ClipboardList,
  Clock,
  RefreshCw,
  ShieldAlert,
} from 'lucide-react';
import {
  CounsellorAlertStatus,
  CounsellorDeliveryChannel,
  CounsellorNotification,
  formatTimeAgo,
} from '../types';

interface CounsellorDeskViewProps {
  notifications: CounsellorNotification[];
  loading: boolean;
  externalChannels: {
    smsConfigured: boolean;
    emailConfigured: boolean;
  };
  onRefresh: () => Promise<void>;
  onUpdateNotification: (
    notificationId: string,
    status: CounsellorAlertStatus,
    counsellorNote: string,
  ) => Promise<void>;
}

const CHANNEL_LABEL: Record<CounsellorDeliveryChannel, string> = {
  inbox_only: 'Care Inbox',
  sms_and_inbox: 'Inbox + SMS',
  email_and_inbox: 'Inbox + Email',
  sms_email_and_inbox: 'Inbox + SMS + Email',
};

function severityStyle(severity: CounsellorNotification['severity']) {
  if (severity === 'high') {
    return {
      border: 'border-rose-400/45',
      bg: 'bg-rose-500/15',
      text: 'text-rose-200',
      label: 'High Risk',
    };
  }
  if (severity === 'elevated') {
    return {
      border: 'border-orange-300/40',
      bg: 'bg-orange-500/15',
      text: 'text-orange-200',
      label: 'Elevated Risk',
    };
  }
  return {
    border: 'border-amber-300/35',
    bg: 'bg-amber-400/15',
    text: 'text-amber-200',
    label: 'Moderate',
  };
}

export const CounsellorDeskView: React.FC<CounsellorDeskViewProps> = ({
  notifications,
  loading,
  externalChannels,
  onRefresh,
  onUpdateNotification,
}) => {
  const [filter, setFilter] = useState<'all' | CounsellorAlertStatus>('all');
  const [draftNotes, setDraftNotes] = useState<Record<string, string>>({});
  const [savingId, setSavingId] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const counts = useMemo(() => {
    return {
      total: notifications.length,
      newCount: notifications.filter((n) => n.status === 'new').length,
      urgentCount: notifications.filter(
        (n) => (n.severity === 'high' || n.severity === 'elevated') && n.status !== 'followed_up',
      ).length,
      moderateCount: notifications.filter((n) => n.severity === 'moderate').length,
    };
  }, [notifications]);

  const filtered = useMemo(() => {
    const rank = { high: 0, elevated: 1, moderate: 2 } as const;
    return notifications
      .filter((n) => (filter === 'all' ? true : n.status === filter))
      .sort((a, b) => {
        if (a.status === 'new' && b.status !== 'new') return -1;
        if (b.status === 'new' && a.status !== 'new') return 1;
        return rank[a.severity] - rank[b.severity];
      });
  }, [filter, notifications]);

  const handleAction = async (
    item: CounsellorNotification,
    nextStatus: CounsellorAlertStatus,
  ) => {
    const note = (draftNotes[item.id] ?? item.counsellorNote ?? '').trim().slice(0, 500);
    setSavingId(item.id);
    try {
      await onUpdateNotification(item.id, nextStatus, note);
    } finally {
      setSavingId(null);
    }
  };

  const handleManualRefresh = async () => {
    setRefreshing(true);
    try {
      await onRefresh();
    } finally {
      setRefreshing(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-xs text-sky-300 font-medium">Campus Care Team Portal</p>
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-white mt-0.5">
            Counsellor Alerts Desk
          </h2>
          <p className="text-sm text-sky-200/80 mt-1 max-w-2xl">
            Students scoring moderate, elevated, or high on clinical screening tests appear here automatically so you can reach out early. Private journal notes are never shared.
          </p>
        </div>

        <button
          type="button"
          onClick={() => void handleManualRefresh()}
          disabled={refreshing}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-sky-200/25 text-sky-100 text-sm font-medium hover:bg-sky-400/10 disabled:opacity-60 transition-colors shrink-0"
        >
          <RefreshCw className={`w-4 h-4 ${refreshing ? 'animate-spin' : ''}`} />
          Refresh Queue
        </button>
      </div>

      {/* KPI Strip */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="glass-panel rounded-2xl p-5 space-y-1">
          <p className="text-xs text-sky-300">Total Alerts</p>
          <p className="font-mono text-3xl font-bold tabular-nums text-white">{counts.total}</p>
        </div>
        <div className="glass-panel rounded-2xl p-5 space-y-1">
          <p className="text-xs text-amber-200">Unreviewed (New)</p>
          <p className="font-mono text-3xl font-bold tabular-nums text-amber-200 flex items-center gap-2">
            <BellRing className="w-5 h-5" />
            {counts.newCount}
          </p>
        </div>
        <div className="glass-panel rounded-2xl p-5 space-y-1">
          <p className="text-xs text-rose-200">Open High / Elevated</p>
          <p className="font-mono text-3xl font-bold tabular-nums text-rose-200 flex items-center gap-2">
            <ShieldAlert className="w-5 h-5" />
            {counts.urgentCount}
          </p>
        </div>
        <div className="glass-panel rounded-2xl p-5 space-y-1">
          <p className="text-xs text-sky-300">Moderate Alerts</p>
          <p className="font-mono text-3xl font-bold tabular-nums text-white">{counts.moderateCount}</p>
        </div>
      </section>

      {/* External channel notice when optional SMS/Email aren't set */}
      {(!externalChannels.smsConfigured || !externalChannels.emailConfigured) && (
        <div className="glass-panel rounded-2xl p-4 border border-sky-300/20 text-xs text-sky-100/80 leading-relaxed">
          <strong className="text-white">External alert channels:</strong>{' '}
          {externalChannels.smsConfigured ? 'SMS active' : 'SMS awaiting TWILIO_* + COUNSELLOR_PHONE'}
          {' · '}
          {externalChannels.emailConfigured
            ? 'Email active'
            : 'Email awaiting RESEND_API_KEY + RESEND_FROM_EMAIL + COUNSELLOR_EMAIL'}
          . All moderate-to-high alerts are delivered immediately to this Care Inbox regardless.
        </div>
      )}

      {/* Filter Tabs */}
      <div className="flex flex-wrap items-center gap-2">
        {(
          [
            ['all', 'All Alerts'],
            ['new', 'New'],
            ['acknowledged', 'Acknowledged'],
            ['followed_up', 'Followed Up'],
          ] as const
        ).map(([key, label]) => (
          <button
            key={key}
            type="button"
            onClick={() => setFilter(key)}
            className={`px-4 py-2 rounded-xl text-xs font-semibold transition-colors ${
              filter === key
                ? 'bg-sky-400 text-slate-950'
                : 'bg-[#041930]/80 border border-sky-200/20 text-sky-100 hover:border-sky-300/45'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {/* Queue */}
      {loading ? (
        <div className="glass-panel rounded-3xl p-8 text-center text-sm text-sky-200/80">
          Loading counsellor alert queue...
        </div>
      ) : filtered.length === 0 ? (
        <div className="glass-panel rounded-3xl p-10 text-center space-y-2">
          <ClipboardList className="w-8 h-8 text-sky-300/70 mx-auto" />
          <p className="font-display text-lg font-semibold text-white">No alerts in this view</p>
          <p className="text-xs text-sky-200/75 max-w-md mx-auto">
            Whenever a student completes a clinical screening test with a moderate, elevated, or high score, a notification will appear here immediately.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {filtered.map((item) => {
            const style = severityStyle(item.severity);
            const noteVal = draftNotes[item.id] ?? item.counsellorNote ?? '';
            const isTerminal = item.status === 'followed_up';
            const isSaving = savingId === item.id;

            return (
              <article
                key={item.id}
                className={`glass-panel-strong rounded-2xl p-5 border ${style.border} space-y-4`}
              >
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                  <div className="space-y-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <span className={`px-2 py-0.5 rounded-md font-semibold ${style.bg} ${style.text}`}>
                        {style.label}
                      </span>
                      <span className="font-mono text-sky-300">
                        {item.testCode} · {item.score}/{item.maxScore}
                      </span>
                      <span className="text-sky-200/60" aria-hidden="true">·</span>
                      <span className="text-sky-200/75">{item.severityLabel}</span>
                    </div>
                    <h3 className="font-display text-lg font-bold text-white">
                      {item.studentName}
                    </h3>
                    <p className="text-xs text-sky-200/75">
                      {item.rollNumber} · {item.department} · {item.yearOfStudy} · {item.college}
                    </p>
                  </div>

                  <div className="text-left sm:text-right text-xs space-y-1 shrink-0">
                    <p
                      className={`font-semibold inline-flex items-center gap-1.5 ${
                        item.status === 'followed_up'
                          ? 'text-teal-300'
                          : item.status === 'acknowledged'
                            ? 'text-sky-300'
                            : 'text-amber-200'
                      }`}
                    >
                      {item.status === 'followed_up' ? (
                        <CheckCircle2 className="w-3.5 h-3.5" />
                      ) : (
                        <Clock className="w-3.5 h-3.5" />
                      )}
                      {item.status === 'followed_up'
                        ? 'Followed Up'
                        : item.status === 'acknowledged'
                          ? 'Acknowledged'
                          : 'New Alert'}
                    </p>
                    <p className="text-sky-200/65 font-mono">
                      {CHANNEL_LABEL[item.deliveryChannel]} · {formatTimeAgo(item.createdAt)}
                    </p>
                  </div>
                </div>

                <p className="text-xs text-sky-100/80 bg-[#041930]/70 border border-sky-200/10 rounded-xl p-3 leading-relaxed">
                  {item.messagePreview}
                </p>

                {isTerminal ? (
                  item.counsellorNote && (
                    <div className="text-xs text-teal-100/90 bg-teal-400/10 border border-teal-300/20 rounded-xl p-3">
                      <strong className="text-teal-200">Follow-up note:</strong> {item.counsellorNote}
                    </div>
                  )
                ) : (
                  <div className="flex flex-col sm:flex-row sm:items-center gap-3 pt-1">
                    <input
                      type="text"
                      maxLength={500}
                      value={noteVal}
                      onChange={(e) =>
                        setDraftNotes((prev) => ({ ...prev, [item.id]: e.target.value }))
                      }
                      placeholder="Add optional outreach or follow-up note..."
                      aria-label={`Counsellor note for ${item.studentName}`}
                      className="flex-1 px-3.5 py-2 rounded-xl bg-[#041930] border border-sky-200/20 text-white placeholder:text-sky-200/40 text-xs focus:outline-none focus:border-sky-400"
                    />
                    <div className="flex items-center gap-2 shrink-0">
                      {item.status === 'new' && (
                        <button
                          type="button"
                          disabled={isSaving}
                          onClick={() => void handleAction(item, 'acknowledged')}
                          className="px-3.5 py-2 rounded-xl border border-sky-300/35 text-sky-100 text-xs font-medium hover:bg-sky-400/10 disabled:opacity-50 transition-colors"
                        >
                          Acknowledge
                        </button>
                      )}
                      <button
                        type="button"
                        disabled={isSaving}
                        onClick={() => void handleAction(item, 'followed_up')}
                        className="px-3.5 py-2 rounded-xl bg-teal-300 hover:bg-teal-200 text-slate-950 text-xs font-semibold disabled:opacity-50 transition-colors"
                      >
                        {isSaving ? 'Saving...' : 'Mark Followed Up'}
                      </button>
                    </div>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
};
