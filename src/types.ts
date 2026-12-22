import { Timestamp } from 'firebase/firestore';

export type AppPage = 'register' | 'login' | 'awareness' | 'home';
export type HomeTab =
  | 'dashboard'
  | 'games'
  | 'streak'
  | 'meetups'
  | 'wearable'
  | 'counsellor'
  | 'profile';

export type YearOfStudy =
  | '1st Year'
  | '2nd Year'
  | '3rd Year'
  | '4th Year'
  | '5th Year';

export type TestCode =
  | 'PHQ-9'
  | 'GAD-7'
  | 'PSS-10'
  | 'PHQ-4'
  | 'HADS'
  | 'ISI'
  | 'AUDIT-C'
  | 'C-SSRS'
  | 'PTQ'
  | 'HIT-6'
  | 'TIPI'
  | 'MI'
  | 'BEHAVIORAL'
  | 'EMOTIONAL'
  | 'ACADEMIC'
  | 'SOCIAL'
  | 'PHYSICAL'
  | 'ENVIRONMENT';

export type AssessmentSeverity =
  | 'minimal'
  | 'mild'
  | 'moderate'
  | 'elevated'
  | 'high'
  | 'strength';

export interface StudentProfile {
  uid: string;
  fullName: string;
  email: string;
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
  awarenessProgress: number;
  awarenessVideo1: number;
  awarenessVideo2: number;
  awarenessSeminar: number;
  pearls: number;
  streakCount: number;
  burnCount: number;
  lastCheckInDate: string;
  unlockedRewards: string[];
  equippedAccessory: string;
  createdAt?: Timestamp | Date;
  updatedAt?: Timestamp | Date;
}

export interface AssessmentResult {
  id: string;
  uid: string;
  testCode: TestCode;
  testTitle: string;
  category: 'clinical' | 'wellbeing';
  score: number;
  maxScore: number;
  stressPercent: number;
  severity: AssessmentSeverity;
  severityLabel: string;
  pearlsEarned: number;
  alertTriggered: boolean;
  summary: string;
  createdAt?: Timestamp | Date;
}

export interface DailyCheckIn {
  id: string;
  uid: string;
  dateKey: string;
  mood: number;
  stressLevel: number;
  energy: number;
  symptoms: string[];
  stressors: string[];
  note: string;
  avishReply: string;
  createdAt?: Timestamp | Date;
}

export interface WearableReading {
  id: string;
  uid: string;
  deviceName: string;
  source: 'bluetooth' | 'tap' | 'manual';
  bpm: number;
  hrvMs: number;
  sleepHours: number;
  steps: number;
  stressIndex: number;
  createdAt?: Timestamp | Date;
}

export interface CounsellorMeetup {
  id: string;
  uid: string;
  counsellorSpecialty: string;
  preferredDate: string;
  preferredSlot: string;
  mode: 'In-Person' | 'Video Call' | 'Phone Call';
  includeParents: boolean;
  parentName: string;
  parentPhone: string;
  shareSummaryOnly: boolean;
  studentNote: string;
  status: 'requested' | 'confirmed' | 'completed' | 'cancelled';
  createdAt?: Timestamp | Date;
  updatedAt?: Timestamp | Date;
}

export interface RiskAlert {
  id: string;
  uid: string;
  testCode: string;
  severityLabel: string;
  score: number;
  contact1Name: string;
  contact1Phone: string;
  contact2Name: string;
  contact2Phone: string;
  deliveryChannel: 'sms_and_log' | 'logged_pending_sms';
  messagePreview: string;
  createdAt?: Timestamp | Date;
}

export type CounsellorDeliveryChannel =
  | 'sms_and_inbox'
  | 'email_and_inbox'
  | 'sms_email_and_inbox'
  | 'inbox_only';

export type CounsellorAlertStatus = 'new' | 'acknowledged' | 'followed_up';

export interface CounsellorNotification {
  id: string;
  uid: string;
  studentName: string;
  college: string;
  department: string;
  yearOfStudy: YearOfStudy;
  rollNumber: string;
  testCode: TestCode;
  testTitle: string;
  score: number;
  maxScore: number;
  severity: 'moderate' | 'elevated' | 'high';
  severityLabel: string;
  deliveryChannel: CounsellorDeliveryChannel;
  status: CounsellorAlertStatus;
  messagePreview: string;
  counsellorNote: string;
  createdAt?: Timestamp | Date;
  updatedAt?: Timestamp | Date;
}

export const BOOTSTRAPPED_COUNSELLOR_EMAIL = 'nvssharmila2907@gmail.com';

export const MASCOT_SRC = '/assets/aistudio/character_e5f27dba.jpeg';

export const STUDENT_STRESSORS = [
  'Exam & Job Stress',
  'Family Financial Problems',
  'College & Peer Pressure',
  'Family Expectations',
  'Relationship Stress',
  'Sleep & Burnout',
];

export const PHONE_REGEX = /^[+]?[0-9\-\s()]{7,20}$/;

export function formatTimeAgo(val?: Timestamp | Date): string {
  if (!val) return 'Just now';
  const date = val instanceof Timestamp ? val.toDate() : val;
  const diffMs = Date.now() - date.getTime();
  const mins = Math.floor(diffMs / 60000);
  if (mins < 1) return 'Just now';
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

export function getTodayKey(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function makeDocId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 9);
  return `${prefix}-${Date.now()}-${rand}`;
}
