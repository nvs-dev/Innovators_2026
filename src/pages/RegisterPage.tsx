import React, { useState } from 'react';
import { User } from 'firebase/auth';
import { ArrowRight, Check, ShieldAlert } from 'lucide-react';
import { AvishMascot } from '../components/AvishMascot';
import { PHONE_REGEX, STUDENT_STRESSORS, StudentProfile, YearOfStudy } from '../types';

interface RegisterPageProps {
  firebaseUser: User | null;
  onGoogleSignIn: () => Promise<User | null>;
  onCompleteRegistration: (
    data: Omit<
      StudentProfile,
      | 'uid'
      | 'email'
      | 'awarenessProgress'
      | 'awarenessVideo1'
      | 'awarenessVideo2'
      | 'awarenessSeminar'
      | 'pearls'
      | 'streakCount'
      | 'burnCount'
      | 'lastCheckInDate'
      | 'unlockedRewards'
      | 'equippedAccessory'
      | 'createdAt'
      | 'updatedAt'
    >,
    user: User,
  ) => Promise<void>;
  onGoToLogin: () => void;
}

const YEARS: YearOfStudy[] = ['1st Year', '2nd Year', '3rd Year', '4th Year', '5th Year'];

export const RegisterPage: React.FC<RegisterPageProps> = ({
  firebaseUser,
  onGoogleSignIn,
  onCompleteRegistration,
  onGoToLogin,
}) => {
  const [fullName, setFullName] = useState(firebaseUser?.displayName || '');
  const [college, setCollege] = useState('');
  const [department, setDepartment] = useState('');
  const [yearOfStudy, setYearOfStudy] = useState<YearOfStudy>('2nd Year');
  const [rollNumber, setRollNumber] = useState('');
  const [age, setAge] = useState('20');
  const [contact1Name, setContact1Name] = useState('');
  const [contact1Relation, setContact1Relation] = useState('Parent');
  const [contact1Phone, setContact1Phone] = useState('');
  const [contact2Name, setContact2Name] = useState('');
  const [contact2Relation, setContact2Relation] = useState('Trusted Friend / Mentor');
  const [contact2Phone, setContact2Phone] = useState('');
  const [primaryStressors, setPrimaryStressors] = useState<string[]>(['Exam & Job Stress']);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const toggleStressor = (tag: string) => {
    setPrimaryStressors((prev) =>
      prev.includes(tag)
        ? prev.filter((item) => item !== tag)
        : prev.length < 6
          ? [...prev, tag]
          : prev,
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    const parsedAge = Number(age);
    if (fullName.trim().length < 2) return setError('Please enter your full name.');
    if (college.trim().length < 2) return setError('Please enter your college or university name.');
    if (department.trim().length < 2) return setError('Please enter your department or major.');
    if (rollNumber.trim().length < 1) return setError('Please enter your student roll or ID number.');
    if (!Number.isFinite(parsedAge) || parsedAge < 15 || parsedAge > 45) {
      return setError('Age must be between 15 and 45.');
    }
    if (contact1Name.trim().length < 1 || !PHONE_REGEX.test(contact1Phone.trim())) {
      return setError('Please provide a valid name and phone number for Emergency Contact 1.');
    }
    if (contact2Name.trim().length < 1 || !PHONE_REGEX.test(contact2Phone.trim())) {
      return setError('Please provide a valid name and phone number for Emergency Contact 2.');
    }
    if (contact1Phone.trim() === contact2Phone.trim()) {
      return setError('Please provide two different phone numbers so alerts reach two people.');
    }

    setSubmitting(true);
    try {
      const user = firebaseUser ?? (await onGoogleSignIn());
      if (!user) {
        setError('Please complete Google sign-in to verify your student account.');
        return;
      }

      await onCompleteRegistration(
        {
          fullName: fullName.trim().slice(0, 100),
          college: college.trim().slice(0, 150),
          department: department.trim().slice(0, 100),
          yearOfStudy,
          rollNumber: rollNumber.trim().slice(0, 40),
          age: Math.round(parsedAge),
          contact1Name: contact1Name.trim().slice(0, 100),
          contact1Relation: contact1Relation.trim().slice(0, 50) || 'Parent',
          contact1Phone: contact1Phone.trim().slice(0, 20),
          contact2Name: contact2Name.trim().slice(0, 100),
          contact2Relation: contact2Relation.trim().slice(0, 50) || 'Mentor',
          contact2Phone: contact2Phone.trim().slice(0, 20),
          primaryStressors: primaryStressors.slice(0, 6),
        },
        user,
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save registration. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen w-full px-4 sm:px-6 lg:px-10 py-6 flex flex-col">
      {/* Top Bar */}
      <header className="max-w-6xl w-full mx-auto flex items-center justify-between gap-8 pb-6">
        <span className="font-display text-xl font-bold tracking-tight text-white whitespace-nowrap shrink-0">
          ShellMate
        </span>
        <nav className="hidden md:flex items-center gap-6 text-sm text-sky-200/80">
          <span className="text-white font-semibold whitespace-nowrap shrink-0">1. Register</span>
          <span className="text-sky-200/40" aria-hidden="true">/</span>
          <span className="whitespace-nowrap shrink-0">2. Login</span>
          <span className="text-sky-200/40" aria-hidden="true">/</span>
          <span className="whitespace-nowrap shrink-0">3. Awareness</span>
          <span className="text-sky-200/40" aria-hidden="true">/</span>
          <span className="whitespace-nowrap shrink-0">4. Home</span>
        </nav>
        <button
          type="button"
          onClick={onGoToLogin}
          className="px-4 py-2 rounded-xl border border-sky-200/25 text-sky-100 text-sm font-medium hover:bg-sky-400/10 transition-colors whitespace-nowrap shrink-0"
        >
          Sign In
        </button>
      </header>

      <main className="max-w-6xl w-full mx-auto flex-1 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start py-4">
        {/* Left column: Hero & Mascot */}
        <div className="lg:col-span-5 lg:sticky lg:top-8 space-y-6">
          <p className="text-xs font-medium text-sky-300 tracking-wide">
            Undergraduate Wellbeing Program · Early Identification & Care
          </p>
          <h1 className="font-display text-3xl sm:text-4xl lg:text-5xl font-bold leading-tight text-white">
            Dive into calmer college days with Shelly.
          </h1>
          <p className="text-sm sm:text-base text-sky-100/80 leading-relaxed max-w-md">
            Chat with our AI guide, complete validated early-risk screening tests (PHQ-9, GAD-7, PSS-10, PTQ Overthinking, HIT-6 Migraine, ISI, AUDIT-C, C-SSRS &amp; Big Five TIPI),
            pair your wearable for BPM tracking, and keep two trusted contacts linked for early support alerts.
          </p>

          <AvishMascot
            size="xl"
            animation="float"
            message="Hey friend! Register once with two trusted emergency numbers so our care team always has your back."
          />

          <div className="pt-2 space-y-2 text-xs text-sky-200/75">
            <p>Built for real campus pressures: exam &amp; job stress · overthinking · migraines · family finances · relationships.</p>
          </div>
        </div>

        {/* Right column: Registration Form */}
        <form
          onSubmit={handleSubmit}
          className="lg:col-span-7 glass-panel-strong rounded-3xl p-6 sm:p-8 space-y-6 animate-pop-in"
        >
          <div>
            <h2 className="font-display text-2xl font-semibold text-white">Student Registration</h2>
            <p className="text-sm text-sky-200/75 mt-1">
              Complete your college profile and emergency alert contacts.
              {firebaseUser?.email && (
                <span className="text-teal-300 font-medium"> Signed in as {firebaseUser.email}</span>
              )}
            </p>
          </div>

          {error && (
            <div className="flex items-start gap-2.5 p-3.5 rounded-xl bg-rose-500/15 border border-rose-400/35 text-rose-100 text-sm">
              <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5 text-rose-300" />
              <span>{error}</span>
            </div>
          )}

          {/* Student Details */}
          <div className="space-y-4">
            <h3 className="text-sm font-semibold text-sky-200 border-b border-sky-200/15 pb-2">
              01. Student Details
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs text-sky-200/80 mb-1.5">Full Name</label>
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Aarav Sharma"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#041930] border border-sky-200/20 text-white placeholder:text-sky-200/35 text-sm focus:outline-none focus:border-sky-400"
                />
              </div>
              <div>
                <label className="block text-xs text-sky-200/80 mb-1.5">College / University</label>
                <input
                  type="text"
                  required
                  value={college}
                  onChange={(e) => setCollege(e.target.value)}
                  placeholder="National Institute of Technology"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#041930] border border-sky-200/20 text-white placeholder:text-sky-200/35 text-sm focus:outline-none focus:border-sky-400"
                />
              </div>
              <div>
                <label className="block text-xs text-sky-200/80 mb-1.5">Department / Branch</label>
                <input
                  type="text"
                  required
                  value={department}
                  onChange={(e) => setDepartment(e.target.value)}
                  placeholder="Computer Science"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#041930] border border-sky-200/20 text-white placeholder:text-sky-200/35 text-sm focus:outline-none focus:border-sky-400"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-sky-200/80 mb-1.5">Year</label>
                  <select
                    value={yearOfStudy}
                    onChange={(e) => setYearOfStudy(e.target.value as YearOfStudy)}
                    className="w-full px-3 py-2.5 rounded-xl bg-[#041930] border border-sky-200/20 text-white text-sm focus:outline-none focus:border-sky-400"
                  >
                    {YEARS.map((y) => (
                      <option key={y} value={y}>
                        {y}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs text-sky-200/80 mb-1.5">Age</label>
                  <input
                    type="number"
                    min={15}
                    max={45}
                    required
                    value={age}
                    onChange={(e) => setAge(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl bg-[#041930] border border-sky-200/20 text-white text-sm tabular-nums focus:outline-none focus:border-sky-400"
                  />
                </div>
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs text-sky-200/80 mb-1.5">Student Roll / ID Number</label>
                <input
                  type="text"
                  required
                  value={rollNumber}
                  onChange={(e) => setRollNumber(e.target.value)}
                  placeholder="23CS041"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#041930] border border-sky-200/20 text-white placeholder:text-sky-200/35 text-sm font-mono focus:outline-none focus:border-sky-400"
                />
              </div>
            </div>
          </div>

          {/* Emergency Contacts (2 Required Numbers) */}
          <div className="space-y-4">
            <div className="border-b border-sky-200/15 pb-2">
              <h3 className="text-sm font-semibold text-sky-200">
                02. Two Emergency Alert Numbers
              </h3>
              <p className="text-xs text-sky-200/65 mt-0.5">
                Used only if an assessment game indicates elevated or high risk. Never spammed or used for daily notes.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <input
                type="text"
                required
                value={contact1Name}
                onChange={(e) => setContact1Name(e.target.value)}
                placeholder="Contact 1 Name"
                aria-label="Emergency contact 1 name"
                className="px-3.5 py-2.5 rounded-xl bg-[#041930] border border-sky-200/20 text-white placeholder:text-sky-200/35 text-sm focus:outline-none focus:border-sky-400"
              />
              <input
                type="text"
                required
                value={contact1Relation}
                onChange={(e) => setContact1Relation(e.target.value)}
                placeholder="Relation (e.g. Mother)"
                aria-label="Emergency contact 1 relation"
                className="px-3.5 py-2.5 rounded-xl bg-[#041930] border border-sky-200/20 text-white placeholder:text-sky-200/35 text-sm focus:outline-none focus:border-sky-400"
              />
              <input
                type="tel"
                required
                value={contact1Phone}
                onChange={(e) => setContact1Phone(e.target.value)}
                placeholder="+91 98765 43210"
                aria-label="Emergency contact 1 phone"
                className="px-3.5 py-2.5 rounded-xl bg-[#041930] border border-sky-200/20 text-white placeholder:text-sky-200/35 text-sm font-mono focus:outline-none focus:border-sky-400"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <input
                type="text"
                required
                value={contact2Name}
                onChange={(e) => setContact2Name(e.target.value)}
                placeholder="Contact 2 Name"
                aria-label="Emergency contact 2 name"
                className="px-3.5 py-2.5 rounded-xl bg-[#041930] border border-sky-200/20 text-white placeholder:text-sky-200/35 text-sm focus:outline-none focus:border-sky-400"
              />
              <input
                type="text"
                required
                value={contact2Relation}
                onChange={(e) => setContact2Relation(e.target.value)}
                placeholder="Relation (e.g. Mentor)"
                aria-label="Emergency contact 2 relation"
                className="px-3.5 py-2.5 rounded-xl bg-[#041930] border border-sky-200/20 text-white placeholder:text-sky-200/35 text-sm focus:outline-none focus:border-sky-400"
              />
              <input
                type="tel"
                required
                value={contact2Phone}
                onChange={(e) => setContact2Phone(e.target.value)}
                placeholder="+91 91234 56789"
                aria-label="Emergency contact 2 phone"
                className="px-3.5 py-2.5 rounded-xl bg-[#041930] border border-sky-200/20 text-white placeholder:text-sky-200/35 text-sm font-mono focus:outline-none focus:border-sky-400"
              />
            </div>
          </div>

          {/* Primary Stressors */}
          <div className="space-y-3">
            <h3 className="text-sm font-semibold text-sky-200 border-b border-sky-200/15 pb-2">
              03. Current Campus Stressors
            </h3>
            <div className="flex flex-wrap gap-2">
              {STUDENT_STRESSORS.map((item) => {
                const active = primaryStressors.includes(item);
                return (
                  <button
                    key={item}
                    type="button"
                    onClick={() => toggleStressor(item)}
                    className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
                      active
                        ? 'bg-sky-400 text-slate-950'
                        : 'bg-[#041930] border border-sky-200/20 text-sky-100/85 hover:border-sky-300/45'
                    }`}
                  >
                    {active && <Check className="w-3.5 h-3.5" />}
                    {item}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-2">
            <button
              type="button"
              onClick={onGoToLogin}
              className="text-sm text-sky-300 hover:text-white underline-offset-4 hover:underline text-left"
            >
              Already registered? Go to Login
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-sky-400 hover:bg-sky-300 disabled:opacity-60 text-slate-950 font-semibold text-sm transition-colors whitespace-nowrap shrink-0"
            >
              {submitting
                ? 'Saving Profile...'
                : firebaseUser
                  ? 'Complete Registration'
                  : 'Register with Google'}
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </form>
      </main>
    </div>
  );
};
