import React, { useState } from 'react';
import { CalendarHeart, CheckCircle2, Users, XCircle } from 'lucide-react';
import { CounsellorMeetup, PHONE_REGEX, StudentProfile } from '../types';
import { AvishMascot } from './AvishMascot';

interface MeetupsViewProps {
  profile: StudentProfile;
  meetups: CounsellorMeetup[];
  onCreateMeetup: (payload: {
    counsellorSpecialty: string;
    preferredDate: string;
    preferredSlot: string;
    mode: 'In-Person' | 'Video Call' | 'Phone Call';
    includeParents: boolean;
    parentName: string;
    parentPhone: string;
    shareSummaryOnly: boolean;
    studentNote: string;
  }) => Promise<void>;
  onCancelMeetup: (meetupId: string) => Promise<void>;
}

const SPECIALTIES = [
  'Academic & Exam/Job Stress',
  'Clinical Screening Follow-Up',
  'Family & Financial Pressure',
  'Relationships & Peer Support',
  'Sleep & Burnout Recovery',
];

const SLOTS = [
  '10:00 AM – 10:45 AM',
  '12:00 PM – 12:45 PM',
  '3:00 PM – 3:45 PM',
  '5:00 PM – 5:45 PM',
];

export const MeetupsView: React.FC<MeetupsViewProps> = ({
  profile,
  meetups,
  onCreateMeetup,
  onCancelMeetup,
}) => {
  const defaultDate = () => {
    const d = new Date();
    d.setDate(d.getDate() + 2);
    return d.toISOString().slice(0, 10);
  };

  const [counsellorSpecialty, setCounsellorSpecialty] = useState(SPECIALTIES[0]);
  const [preferredDate, setPreferredDate] = useState(defaultDate());
  const [preferredSlot, setPreferredSlot] = useState(SLOTS[1]);
  const [mode, setMode] = useState<'In-Person' | 'Video Call' | 'Phone Call'>('In-Person');
  const [includeParents, setIncludeParents] = useState(true);
  const [parentName, setParentName] = useState(profile.contact1Name);
  const [parentPhone, setParentPhone] = useState(profile.contact1Phone);
  const [shareSummaryOnly, setShareSummaryOnly] = useState(true);
  const [studentNote, setStudentNote] = useState('');
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setNotice('');
    if (includeParents && parentPhone.trim() && !PHONE_REGEX.test(parentPhone.trim())) {
      return setError('Please enter a valid parent phone number.');
    }

    setSaving(true);
    try {
      await onCreateMeetup({
        counsellorSpecialty,
        preferredDate,
        preferredSlot,
        mode,
        includeParents,
        parentName: includeParents ? parentName.trim().slice(0, 100) : '',
        parentPhone: includeParents ? parentPhone.trim().slice(0, 20) : '',
        shareSummaryOnly,
        studentNote: studentNote.trim().slice(0, 600),
      });
      setStudentNote('');
      setNotice('Meetup request scheduled securely! Your campus wellness team will confirm your slot.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to book meetup right now.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-display text-2xl sm:text-3xl font-bold text-white">
          Counsellor & Parent Meetups
        </h2>
        <p className="text-sm text-sky-200/80 mt-1">
          A safe, guided conversation bridging students, college counsellors, and parents when needed.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <form
          onSubmit={handleSubmit}
          className="lg:col-span-7 glass-panel-strong rounded-3xl p-6 space-y-5"
        >
          <AvishMascot
            size="sm"
            animation="float"
            accessory={profile.equippedAccessory}
            message="You stay in control: choose whether to invite parents and share only your high-level screening tier."
          />

          {notice && (
            <div className="flex items-center gap-2 px-4 py-3 rounded-xl bg-teal-400/15 border border-teal-300/35 text-teal-100 text-sm">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              {notice}
            </div>
          )}
          {error && (
            <div className="px-4 py-3 rounded-xl bg-rose-500/15 border border-rose-400/35 text-rose-100 text-sm">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-xs text-sky-200/80 mb-1.5">Counsellor Focus</label>
              <select
                value={counsellorSpecialty}
                onChange={(e) => setCounsellorSpecialty(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#041930] border border-sky-200/20 text-white text-sm focus:outline-none focus:border-sky-400"
              >
                {SPECIALTIES.map((sp) => (
                  <option key={sp} value={sp}>
                    {sp}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs text-sky-200/80 mb-1.5">Preferred Date</label>
              <input
                type="date"
                required
                value={preferredDate}
                onChange={(e) => setPreferredDate(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#041930] border border-sky-200/20 text-white text-sm font-mono focus:outline-none focus:border-sky-400"
              />
            </div>
            <div>
              <label className="block text-xs text-sky-200/80 mb-1.5">Time Slot</label>
              <select
                value={preferredSlot}
                onChange={(e) => setPreferredSlot(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#041930] border border-sky-200/20 text-white text-sm focus:outline-none focus:border-sky-400"
              >
                {SLOTS.map((sl) => (
                  <option key={sl} value={sl}>
                    {sl}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="space-y-2">
            <p className="text-xs text-sky-200/80">Meeting Format</p>
            <div className="flex flex-wrap gap-2">
              {(['In-Person', 'Video Call', 'Phone Call'] as const).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setMode(m)}
                  className={`px-4 py-2 rounded-xl text-xs font-medium border transition-colors ${
                    mode === m
                      ? 'bg-sky-400 text-slate-950 border-sky-300'
                      : 'bg-[#041930] border-sky-200/20 text-sky-100 hover:border-sky-300/45'
                  }`}
                >
                  {m}
                </button>
              ))}
            </div>
          </div>

          <div className="border-t border-sky-200/15 pt-4 space-y-3">
            <label className="flex items-center gap-3 cursor-pointer text-sm text-white">
              <input
                type="checkbox"
                checked={includeParents}
                onChange={(e) => setIncludeParents(e.target.checked)}
                className="w-4 h-4 accent-teal-300"
              />
              <span className="inline-flex items-center gap-1.5">
                <Users className="w-4 h-4 text-teal-300" />
                Include Parents in this Supportive Meetup
              </span>
            </label>

            {includeParents && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  type="text"
                  value={parentName}
                  onChange={(e) => setParentName(e.target.value)}
                  placeholder="Parent / Guardian Name"
                  className="px-3.5 py-2.5 rounded-xl bg-[#041930] border border-sky-200/20 text-white text-sm focus:outline-none focus:border-sky-400"
                />
                <input
                  type="tel"
                  value={parentPhone}
                  onChange={(e) => setParentPhone(e.target.value)}
                  placeholder="Parent Phone Number"
                  className="px-3.5 py-2.5 rounded-xl bg-[#041930] border border-sky-200/20 text-white text-sm font-mono focus:outline-none focus:border-sky-400"
                />
              </div>
            )}

            <label className="flex items-center gap-3 cursor-pointer text-xs text-sky-100/85">
              <input
                type="checkbox"
                checked={shareSummaryOnly}
                onChange={(e) => setShareSummaryOnly(e.target.checked)}
                className="w-4 h-4 accent-sky-400"
              />
              Share only high-level screening summary tier (never private journal entries)
            </label>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs text-sky-200/80">Optional note for the counsellor</label>
            <textarea
              rows={3}
              maxLength={600}
              value={studentNote}
              onChange={(e) => setStudentNote(e.target.value)}
              placeholder="What would you like help talking through?"
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#041930] border border-sky-200/20 text-white placeholder:text-sky-200/35 text-sm focus:outline-none focus:border-sky-400 resize-none"
            />
          </div>

          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-teal-300 hover:bg-teal-200 disabled:opacity-60 text-slate-950 font-semibold text-sm transition-colors"
          >
            <CalendarHeart className="w-4 h-4" />
            {saving ? 'Scheduling...' : 'Request Counsellor Meetup'}
          </button>
        </form>

        {/* Upcoming & Past Meetups */}
        <div className="lg:col-span-5 glass-panel rounded-3xl p-6 space-y-4">
          <h3 className="font-display text-lg font-semibold text-white">Your Scheduled Meetups</h3>
          {meetups.length === 0 ? (
            <p className="text-sm text-sky-200/75 leading-relaxed">
              No meetups scheduled yet. Use the form whenever you&apos;d like a warm conversation with a campus counsellor—with or without parents.
            </p>
          ) : (
            <div className="divide-y divide-sky-200/10 space-y-3">
              {meetups.map((m) => (
                <div key={m.id} className="pt-3 first:pt-0 space-y-1.5">
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-sm font-semibold text-white">{m.counsellorSpecialty}</p>
                    <span
                      className={`text-xs font-mono shrink-0 ${
                        m.status === 'cancelled'
                          ? 'text-rose-300'
                          : m.status === 'confirmed'
                            ? 'text-teal-300'
                            : 'text-sky-300'
                      }`}
                    >
                      {m.status}
                    </span>
                  </div>
                  <p className="text-xs text-sky-200/80 font-mono">
                    {m.preferredDate} · {m.preferredSlot} · {m.mode}
                  </p>
                  {m.includeParents && (
                    <p className="text-xs text-teal-200/85">
                      Includes parent: {m.parentName || 'Parent'} {m.parentPhone ? `(${m.parentPhone})` : ''}
                    </p>
                  )}
                  {(m.status === 'requested' || m.status === 'confirmed') && (
                    <button
                      type="button"
                      onClick={() => void onCancelMeetup(m.id)}
                      className="inline-flex items-center gap-1 text-xs text-rose-300 hover:text-rose-200 pt-1"
                    >
                      <XCircle className="w-3.5 h-3.5" />
                      Cancel Meetup
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
