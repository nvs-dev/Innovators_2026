import React, { useState } from 'react';
import { Check, LogOut, Save, ShieldAlert } from 'lucide-react';
import { PHONE_REGEX, STUDENT_STRESSORS, StudentProfile, YearOfStudy } from '../types';
import { AvishMascot } from './AvishMascot';

interface ProfileViewProps {
  profile: StudentProfile;
  onUpdateProfile: (updates: {
    fullName: string;
    college: string;
    department: string;
    yearOfStudy: YearOfStudy;
    rollNumber: string;
    age: number;
    contact1Name: string;
    contact1Relation: string;
    contact1Phone: string;
    contact2Name: string;
    contact2Relation: string;
    contact2Phone: string;
    primaryStressors: string[];
  }) => Promise<void>;
  onSignOut: () => void;
}

const YEARS: YearOfStudy[] = ['1st Year', '2nd Year', '3rd Year', '4th Year', '5th Year'];

export const ProfileView: React.FC<ProfileViewProps> = ({
  profile,
  onUpdateProfile,
  onSignOut,
}) => {
  const [editing, setEditing] = useState(false);
  const [fullName, setFullName] = useState(profile.fullName);
  const [college, setCollege] = useState(profile.college);
  const [department, setDepartment] = useState(profile.department);
  const [yearOfStudy, setYearOfStudy] = useState<YearOfStudy>(profile.yearOfStudy);
  const [rollNumber, setRollNumber] = useState(profile.rollNumber);
  const [age, setAge] = useState(String(profile.age));
  const [contact1Name, setContact1Name] = useState(profile.contact1Name);
  const [contact1Relation, setContact1Relation] = useState(profile.contact1Relation);
  const [contact1Phone, setContact1Phone] = useState(profile.contact1Phone);
  const [contact2Name, setContact2Name] = useState(profile.contact2Name);
  const [contact2Relation, setContact2Relation] = useState(profile.contact2Relation);
  const [contact2Phone, setContact2Phone] = useState(profile.contact2Phone);
  const [primaryStressors, setPrimaryStressors] = useState<string[]>(profile.primaryStressors);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const toggleStressor = (item: string) => {
    setPrimaryStressors((prev) =>
      prev.includes(item)
        ? prev.filter((s) => s !== item)
        : prev.length < 6
          ? [...prev, item]
          : prev,
    );
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setMessage('');
    if (!PHONE_REGEX.test(contact1Phone.trim()) || !PHONE_REGEX.test(contact2Phone.trim())) {
      return setError('Both emergency contact numbers must be valid phone numbers.');
    }
    setSaving(true);
    try {
      await onUpdateProfile({
        fullName: fullName.trim().slice(0, 100),
        college: college.trim().slice(0, 150),
        department: department.trim().slice(0, 100),
        yearOfStudy,
        rollNumber: rollNumber.trim().slice(0, 40),
        age: Math.max(15, Math.min(45, Number(age) || profile.age)),
        contact1Name: contact1Name.trim().slice(0, 100),
        contact1Relation: contact1Relation.trim().slice(0, 50),
        contact1Phone: contact1Phone.trim().slice(0, 20),
        contact2Name: contact2Name.trim().slice(0, 100),
        contact2Relation: contact2Relation.trim().slice(0, 50),
        contact2Phone: contact2Phone.trim().slice(0, 20),
        primaryStressors: primaryStressors.slice(0, 6),
      });
      setEditing(false);
      setMessage('Profile details updated securely.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save profile updates.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6 max-w-4xl">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <AvishMascot
            size="lg"
            animation="float"
            accessory={profile.equippedAccessory}
          />
          <div>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-white">
              {profile.fullName}
            </h2>
            <p className="text-sm text-sky-200/80">
              {profile.email} · {profile.rollNumber}
            </p>
            <p className="text-xs text-teal-300 mt-1 font-mono tabular-nums">
              Awareness {profile.awarenessProgress}% · {profile.pearls} Pearls · {profile.streakCount} day streak
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => setEditing((v) => !v)}
            className="px-4 py-2 rounded-xl border border-sky-200/25 text-sky-100 text-sm font-medium hover:bg-sky-400/10 transition-colors"
          >
            {editing ? 'Cancel' : 'Edit Profile'}
          </button>
          <button
            type="button"
            onClick={onSignOut}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-rose-500/20 border border-rose-400/35 text-rose-100 text-sm font-medium hover:bg-rose-500/30 transition-colors"
          >
            <LogOut className="w-4 h-4" />
            Sign Out
          </button>
        </div>
      </div>

      {message && (
        <div className="px-4 py-3 rounded-xl bg-teal-400/15 border border-teal-300/35 text-teal-100 text-sm">
          {message}
        </div>
      )}
      {error && (
        <div className="flex items-center gap-2 px-4 py-3 rounded-xl bg-rose-500/15 border border-rose-400/35 text-rose-100 text-sm">
          <ShieldAlert className="w-4 h-4 shrink-0" />
          {error}
        </div>
      )}

      {editing ? (
        <form
          onSubmit={handleSave}
          className="glass-panel-strong rounded-3xl p-6 sm:p-7 space-y-5"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs text-sky-200/80 mb-1">Full Name</label>
              <input
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#041930] border border-sky-200/20 text-white text-sm"
              />
            </div>
            <div>
              <label className="block text-xs text-sky-200/80 mb-1">College</label>
              <input
                type="text"
                required
                value={college}
                onChange={(e) => setCollege(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#041930] border border-sky-200/20 text-white text-sm"
              />
            </div>
            <div>
              <label className="block text-xs text-sky-200/80 mb-1">Department</label>
              <input
                type="text"
                required
                value={department}
                onChange={(e) => setDepartment(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#041930] border border-sky-200/20 text-white text-sm"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs text-sky-200/80 mb-1">Year</label>
                <select
                  value={yearOfStudy}
                  onChange={(e) => setYearOfStudy(e.target.value as YearOfStudy)}
                  className="w-full px-3 py-2.5 rounded-xl bg-[#041930] border border-sky-200/20 text-white text-sm"
                >
                  {YEARS.map((y) => (
                    <option key={y} value={y}>
                      {y}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs text-sky-200/80 mb-1">Age</label>
                <input
                  type="number"
                  min={15}
                  max={45}
                  value={age}
                  onChange={(e) => setAge(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl bg-[#041930] border border-sky-200/20 text-white text-sm font-mono tabular-nums"
                />
              </div>
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs text-sky-200/80 mb-1">Roll Number</label>
              <input
                type="text"
                value={rollNumber}
                onChange={(e) => setRollNumber(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#041930] border border-sky-200/20 text-white text-sm font-mono"
              />
            </div>
          </div>

          <div className="border-t border-sky-200/15 pt-4 space-y-3">
            <h3 className="text-sm font-semibold text-sky-200">Emergency Alert Contacts</h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <input
                type="text"
                value={contact1Name}
                onChange={(e) => setContact1Name(e.target.value)}
                className="px-3.5 py-2.5 rounded-xl bg-[#041930] border border-sky-200/20 text-white text-sm"
              />
              <input
                type="text"
                value={contact1Relation}
                onChange={(e) => setContact1Relation(e.target.value)}
                className="px-3.5 py-2.5 rounded-xl bg-[#041930] border border-sky-200/20 text-white text-sm"
              />
              <input
                type="tel"
                value={contact1Phone}
                onChange={(e) => setContact1Phone(e.target.value)}
                className="px-3.5 py-2.5 rounded-xl bg-[#041930] border border-sky-200/20 text-white text-sm font-mono"
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <input
                type="text"
                value={contact2Name}
                onChange={(e) => setContact2Name(e.target.value)}
                className="px-3.5 py-2.5 rounded-xl bg-[#041930] border border-sky-200/20 text-white text-sm"
              />
              <input
                type="text"
                value={contact2Relation}
                onChange={(e) => setContact2Relation(e.target.value)}
                className="px-3.5 py-2.5 rounded-xl bg-[#041930] border border-sky-200/20 text-white text-sm"
              />
              <input
                type="tel"
                value={contact2Phone}
                onChange={(e) => setContact2Phone(e.target.value)}
                className="px-3.5 py-2.5 rounded-xl bg-[#041930] border border-sky-200/20 text-white text-sm font-mono"
              />
            </div>
          </div>

          <div className="space-y-2">
            <h3 className="text-sm font-semibold text-sky-200">Focus Stressors</h3>
            <div className="flex flex-wrap gap-2">
              {STUDENT_STRESSORS.map((item) => {
                const active = primaryStressors.includes(item);
                return (
                  <button
                    key={item}
                    type="button"
                    onClick={() => toggleStressor(item)}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium ${
                      active
                        ? 'bg-sky-400 text-slate-950'
                        : 'bg-[#041930] border border-sky-200/20 text-sky-100/80'
                    }`}
                  >
                    {active && <Check className="w-3.5 h-3.5" />}
                    {item}
                  </button>
                );
              })}
            </div>
          </div>

          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-sky-400 hover:bg-sky-300 text-slate-950 font-semibold text-sm transition-colors"
          >
            <Save className="w-4 h-4" />
            {saving ? 'Saving...' : 'Save Changes'}
          </button>
        </form>
      ) : (
        <div className="glass-panel rounded-3xl p-6 sm:p-7 grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="space-y-3">
            <h3 className="text-sm font-semibold text-sky-200 border-b border-sky-200/15 pb-2">
              Academic Information
            </h3>
            <dl className="space-y-2 text-sm">
              <div className="flex justify-between gap-4">
                <dt className="text-sky-200/70">College</dt>
                <dd className="text-white text-right">{profile.college}</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-sky-200/70">Department</dt>
                <dd className="text-white text-right">{profile.department}</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-sky-200/70">Year & Age</dt>
                <dd className="text-white font-mono tabular-nums">{profile.yearOfStudy} · {profile.age}</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-sky-200/70">Roll Number</dt>
                <dd className="text-white font-mono">{profile.rollNumber}</dd>
              </div>
            </dl>
          </div>

          <div className="space-y-3">
            <h3 className="text-sm font-semibold text-sky-200 border-b border-sky-200/15 pb-2">
              Early Risk Alert Contacts
            </h3>
            <dl className="space-y-3 text-sm">
              <div>
                <dt className="text-sky-200/70 text-xs">{profile.contact1Relation}</dt>
                <dd className="text-white font-medium">
                  {profile.contact1Name} · <span className="font-mono">{profile.contact1Phone}</span>
                </dd>
              </div>
              <div>
                <dt className="text-sky-200/70 text-xs">{profile.contact2Relation}</dt>
                <dd className="text-white font-medium">
                  {profile.contact2Name} · <span className="font-mono">{profile.contact2Phone}</span>
                </dd>
              </div>
            </dl>
          </div>

          <div className="md:col-span-2 border-t border-sky-200/15 pt-4 space-y-1.5">
            <h3 className="text-sm font-semibold text-sky-200">Tracked Campus Stressors</h3>
            <p className="text-sm text-sky-100/85">
              {profile.primaryStressors.length ? profile.primaryStressors.join(' · ') : 'None selected'}
            </p>
          </div>
        </div>
      )}
    </div>
  );
};
