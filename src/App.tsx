import { useCallback, useEffect, useState } from 'react';
import {
  User,
  onAuthStateChanged,
  signInWithPopup,
  signOut,
} from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import { CounsellorDeskView } from './components/CounsellorDeskView';
import { DashboardView } from './components/DashboardView';
import { ErrorBoundary } from './components/ErrorBoundary';
import { GameArcade } from './components/GameArcade';
import { GamePlayerModal } from './components/GamePlayerModal';
import { MeetupsView } from './components/MeetupsView';
import { OceanBackground } from './components/OceanBackground';
import { ProfileView } from './components/ProfileView';
import { StreakJournalView } from './components/StreakJournalView';
import { WearableView } from './components/WearableView';
import { AssessmentGameDef, RewardItem, ScoreEvaluation } from './data/assessments';
import {
  OperationType,
  auth,
  db,
  googleProvider,
  handleFirestoreError,
} from './lib/firebase';
import { AwarenessPage } from './pages/AwarenessPage';
import { LoginPage } from './pages/LoginPage';
import { RegisterPage } from './pages/RegisterPage';
import {
  AppPage,
  AssessmentResult,
  BOOTSTRAPPED_COUNSELLOR_EMAIL,
  CounsellorAlertStatus,
  CounsellorDeliveryChannel,
  CounsellorMeetup,
  CounsellorNotification,
  DailyCheckIn,
  HomeTab,
  RiskAlert,
  StudentProfile,
  WearableReading,
  YearOfStudy,
  getTodayKey,
  makeDocId,
} from './types';

function sortByCreatedDesc<T extends { createdAt?: { toMillis?: () => number } | Date }>(
  items: T[],
): T[] {
  return [...items].sort((a, b) => {
    const msA =
      a.createdAt && typeof a.createdAt === 'object' && 'toMillis' in a.createdAt && a.createdAt.toMillis
        ? a.createdAt.toMillis()
        : a.createdAt instanceof Date
          ? a.createdAt.getTime()
          : 0;
    const msB =
      b.createdAt && typeof b.createdAt === 'object' && 'toMillis' in b.createdAt && b.createdAt.toMillis
        ? b.createdAt.toMillis()
        : b.createdAt instanceof Date
          ? b.createdAt.getTime()
          : 0;
    return msB - msA;
  });
}

function MindSeaApp() {
  const [authReady, setAuthReady] = useState(false);
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<StudentProfile | null>(null);
  const [page, setPage] = useState<AppPage>('register');
  const [justRegistered, setJustRegistered] = useState(false);
  const [activeTab, setActiveTab] = useState<HomeTab>('dashboard');
  const [activeGame, setActiveGame] = useState<AssessmentGameDef | null>(null);

  const [assessments, setAssessments] = useState<AssessmentResult[]>([]);
  const [checkIns, setCheckIns] = useState<DailyCheckIn[]>([]);
  const [wearables, setWearables] = useState<WearableReading[]>([]);
  const [meetups, setMeetups] = useState<CounsellorMeetup[]>([]);
  const [riskAlerts, setRiskAlerts] = useState<RiskAlert[]>([]);
  const [counsellorNotifications, setCounsellorNotifications] = useState<CounsellorNotification[]>([]);
  const [counsellorInbox, setCounsellorInbox] = useState<CounsellorNotification[]>([]);
  const [isCounsellor, setIsCounsellor] = useState(false);
  const [loadingInbox, setLoadingInbox] = useState(false);
  const [externalChannels, setExternalChannels] = useState({
    smsConfigured: false,
    emailConfigured: false,
  });
  const [toast, setToast] = useState('');

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast((curr) => (curr === msg ? '' : curr)), 4000);
  }, []);

  const loadCounsellorInbox = useCallback(async () => {
    setLoadingInbox(true);
    try {
      const snap = await getDocs(
        query(collection(db, 'counsellor_notifications'), limit(100)),
      );
      setCounsellorInbox(
        sortByCreatedDesc(snap.docs.map((d) => d.data() as CounsellorNotification)),
      );
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, 'counsellor_notifications');
    } finally {
      setLoadingInbox(false);
    }
  }, []);

  const checkCounsellorStatus = useCallback(async (user: User): Promise<boolean> => {
    if (!user.emailVerified) return false;
    if (user.email === BOOTSTRAPPED_COUNSELLOR_EMAIL) return true;
    try {
      const roleSnap = await getDoc(doc(db, 'counsellors', user.uid));
      return roleSnap.exists();
    } catch {
      return false;
    }
  }, []);

  const loadStudentData = useCallback(async (uid: string) => {
    try {
      const [assessSnap, checkSnap, wearSnap, meetSnap, alertSnap, cnSnap] = await Promise.all([
        getDocs(query(collection(db, 'assessments'), where('uid', '==', uid), limit(50))),
        getDocs(query(collection(db, 'checkins'), where('uid', '==', uid), limit(50))),
        getDocs(query(collection(db, 'wearable_readings'), where('uid', '==', uid), limit(50))),
        getDocs(query(collection(db, 'meetups'), where('uid', '==', uid), limit(30))),
        getDocs(query(collection(db, 'risk_alerts'), where('uid', '==', uid), limit(30))),
        getDocs(query(collection(db, 'counsellor_notifications'), where('uid', '==', uid), limit(30))),
      ]);

      setAssessments(
        sortByCreatedDesc(assessSnap.docs.map((d) => d.data() as AssessmentResult)),
      );
      setCheckIns(sortByCreatedDesc(checkSnap.docs.map((d) => d.data() as DailyCheckIn)));
      setWearables(sortByCreatedDesc(wearSnap.docs.map((d) => d.data() as WearableReading)));
      setMeetups(sortByCreatedDesc(meetSnap.docs.map((d) => d.data() as CounsellorMeetup)));
      setRiskAlerts(sortByCreatedDesc(alertSnap.docs.map((d) => d.data() as RiskAlert)));
      setCounsellorNotifications(
        sortByCreatedDesc(cnSnap.docs.map((d) => d.data() as CounsellorNotification)),
      );
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, 'assessments');
    }
  }, []);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (user) => {
      setFirebaseUser(user);
      if (!user) {
        setProfile(null);
        setAssessments([]);
        setCheckIns([]);
        setWearables([]);
        setMeetups([]);
        setRiskAlerts([]);
        setCounsellorNotifications([]);
        setCounsellorInbox([]);
        setIsCounsellor(false);
        setAuthReady(true);
        return;
      }

      try {
        const [snap, counsellorFlag] = await Promise.all([
          getDoc(doc(db, 'students', user.uid)),
          checkCounsellorStatus(user),
        ]);
        setIsCounsellor(counsellorFlag);
        if (counsellorFlag) {
          void loadCounsellorInbox();
          void fetch('/api/health')
            .then((r) => (r.ok ? r.json() : null))
            .then((health: { counsellorSmsConfigured?: boolean; counsellorEmailConfigured?: boolean } | null) => {
              if (health) {
                setExternalChannels({
                  smsConfigured: Boolean(health.counsellorSmsConfigured),
                  emailConfigured: Boolean(health.counsellorEmailConfigured),
                });
              }
            })
            .catch(() => {});
        }
        if (snap.exists()) {
          const data = snap.data() as StudentProfile;
          setProfile(data);
          await loadStudentData(user.uid);
          // Only route automatically on initial load
          setPage((prev) => {
            if (prev === 'register' || prev === 'login') {
              return data.awarenessProgress >= 75 ? 'home' : 'awareness';
            }
            return prev;
          });
        } else {
          setProfile(null);
          setPage('register');
        }
      } catch (error) {
        handleFirestoreError(error, OperationType.GET, `students/${user.uid}`);
      } finally {
        setAuthReady(true);
      }
    });
    return unsub;
  }, [checkCounsellorStatus, loadCounsellorInbox, loadStudentData]);

  const handleGoogleSignIn = async (): Promise<User | null> => {
    const res = await signInWithPopup(auth, googleProvider);
    setFirebaseUser(res.user);
    return res.user;
  };

  const handleCompleteRegistration = async (
    form: {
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
    },
    user: User,
  ) => {
    const ref = doc(db, 'students', user.uid);
    const existing = await getDoc(ref);
    if (existing.exists()) {
      const data = existing.data() as StudentProfile;
      setProfile(data);
      await loadStudentData(user.uid);
      setJustRegistered(false);
      setPage('login');
      showToast('Account already exists—continue on the Login screen.');
      return;
    }

    const newProfile: Omit<StudentProfile, 'createdAt' | 'updatedAt'> & {
      createdAt: ReturnType<typeof serverTimestamp>;
      updatedAt: ReturnType<typeof serverTimestamp>;
    } = {
      uid: user.uid,
      fullName: form.fullName,
      email: (user.email || '').slice(0, 150),
      college: form.college,
      department: form.department,
      yearOfStudy: form.yearOfStudy,
      rollNumber: form.rollNumber,
      age: form.age,
      contact1Name: form.contact1Name,
      contact1Relation: form.contact1Relation,
      contact1Phone: form.contact1Phone,
      contact2Name: form.contact2Name,
      contact2Relation: form.contact2Relation,
      contact2Phone: form.contact2Phone,
      primaryStressors: form.primaryStressors,
      awarenessProgress: 0,
      awarenessVideo1: 0,
      awarenessVideo2: 0,
      awarenessSeminar: 0,
      pearls: 50,
      streakCount: 0,
      burnCount: 0,
      lastCheckInDate: '',
      unlockedRewards: [],
      equippedAccessory: '',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };

    try {
      await setDoc(ref, newProfile);
      const savedSnap = await getDoc(ref);
      setProfile(savedSnap.data() as StudentProfile);
      setJustRegistered(true);
      // Strict user flow: Registration -> Login -> Awareness (>=75%) -> Home
      setPage('login');
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, `students/${user.uid}`);
    }
  };

  const handleLoginClick = async () => {
    const user = firebaseUser ?? (await handleGoogleSignIn());
    if (!user) return;
    try {
      const [snap, counsellorFlag] = await Promise.all([
        getDoc(doc(db, 'students', user.uid)),
        checkCounsellorStatus(user),
      ]);
      setIsCounsellor(counsellorFlag);
      if (!snap.exists()) {
        setPage('register');
        showToast('Complete your student registration first.');
        return;
      }
      const data = snap.data() as StudentProfile;
      setProfile(data);
      setJustRegistered(false);
      await loadStudentData(user.uid);
      if (counsellorFlag) void loadCounsellorInbox();
      setPage(data.awarenessProgress >= 75 ? 'home' : 'awareness');
    } catch (error) {
      handleFirestoreError(error, OperationType.GET, `students/${user.uid}`);
    }
  };

  const handleSignOut = async () => {
    await signOut(auth);
    setJustRegistered(false);
    setActiveTab('dashboard');
    setPage('login');
  };

  const handleUpdateAwareness = async (v1: number, v2: number, sem: number, total: number) => {
    if (!profile) return;
    try {
      await updateDoc(doc(db, 'students', profile.uid), {
        awarenessVideo1: v1,
        awarenessVideo2: v2,
        awarenessSeminar: sem,
        awarenessProgress: total,
        updatedAt: serverTimestamp(),
      });
      setProfile((p) =>
        p
          ? {
              ...p,
              awarenessVideo1: v1,
              awarenessVideo2: v2,
              awarenessSeminar: sem,
              awarenessProgress: total,
            }
          : p,
      );
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `students/${profile.uid}`);
    }
  };

  const handleSaveGameResult = async (
    game: AssessmentGameDef,
    evaluation: ScoreEvaluation,
    pearlsEarned: number,
  ): Promise<{
    alertChannel?: 'sms_and_log' | 'logged_pending_sms';
    messagePreview?: string;
    counsellorNotified?: boolean;
    counsellorChannel?: CounsellorDeliveryChannel;
  }> => {
    if (!profile) return {};
    const assessId = makeDocId('as');
    const resultDoc = {
      id: assessId,
      uid: profile.uid,
      testCode: game.code,
      testTitle: game.title.slice(0, 120),
      category: game.category,
      score: evaluation.score,
      maxScore: evaluation.maxScore,
      stressPercent: evaluation.stressPercent,
      severity: evaluation.severity,
      severityLabel: evaluation.severityLabel.slice(0, 80),
      pearlsEarned,
      alertTriggered: evaluation.alertTriggered,
      summary: evaluation.summary.slice(0, 400),
      createdAt: serverTimestamp(),
    };

    try {
      await setDoc(doc(db, 'assessments', assessId), resultDoc);
      const nextPearls = Math.min(1000000, profile.pearls + pearlsEarned);
      await updateDoc(doc(db, 'students', profile.uid), {
        pearls: nextPearls,
        updatedAt: serverTimestamp(),
      });
      setProfile((p) => (p ? { ...p, pearls: nextPearls } : p));
      setAssessments((prev) => [
        { ...resultDoc, createdAt: new Date() },
        ...prev,
      ]);
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, `assessments/${assessId}`);
    }

    const shouldNotifyCounsellor =
      game.category === 'clinical' &&
      (evaluation.severity === 'moderate' ||
        evaluation.severity === 'elevated' ||
        evaluation.severity === 'high');

    let counsellorNotified = false;
    let counsellorChannel: CounsellorDeliveryChannel | undefined;

    // 1. Notify campus counsellor whenever a clinical score is moderate, elevated, or high
    if (shouldNotifyCounsellor) {
      const severityTier = evaluation.severity as 'moderate' | 'elevated' | 'high';
      const urgency =
        severityTier === 'high' ? 'URGENT' : severityTier === 'elevated' ? 'ELEVATED' : 'MODERATE';
      let channel: CounsellorDeliveryChannel = 'inbox_only';
      let cnPreview =
        `[ShellMate Counsellor Alert - ${urgency}] ${profile.fullName} (${profile.rollNumber}, ${profile.department}, ${profile.yearOfStudy}, ${profile.college}) scored ${evaluation.score}/${evaluation.maxScore} on ${game.code} (${evaluation.severityLabel}). Please review and follow up warmly.`.slice(
          0,
          490,
        );

      try {
        const resp = await fetch('/api/counsellor/notify', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            studentName: profile.fullName,
            college: profile.college,
            department: profile.department,
            yearOfStudy: profile.yearOfStudy,
            rollNumber: profile.rollNumber,
            testCode: game.code,
            severity: severityTier,
            severityLabel: evaluation.severityLabel,
            score: evaluation.score,
            maxScore: evaluation.maxScore,
          }),
        });
        if (resp.ok) {
          const json = (await resp.json()) as {
            deliveryChannel?: CounsellorDeliveryChannel;
            messagePreview?: string;
          };
          if (json.deliveryChannel) channel = json.deliveryChannel;
          if (json.messagePreview) cnPreview = json.messagePreview.slice(0, 490);
        }
      } catch (err) {
        console.error('Counsellor notify endpoint unreachable:', err);
      }

      const cnId = makeDocId('cn');
      const cnDoc = {
        id: cnId,
        uid: profile.uid,
        studentName: profile.fullName.slice(0, 100),
        college: profile.college.slice(0, 150),
        department: profile.department.slice(0, 100),
        yearOfStudy: profile.yearOfStudy,
        rollNumber: profile.rollNumber.slice(0, 40),
        testCode: game.code,
        testTitle: game.title.slice(0, 120),
        score: evaluation.score,
        maxScore: evaluation.maxScore,
        severity: severityTier,
        severityLabel: evaluation.severityLabel.slice(0, 80),
        deliveryChannel: channel,
        status: 'new' as const,
        messagePreview: cnPreview,
        counsellorNote: '',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };

      try {
        await setDoc(doc(db, 'counsellor_notifications', cnId), cnDoc);
        const localItem: CounsellorNotification = {
          ...cnDoc,
          createdAt: new Date(),
          updatedAt: new Date(),
        };
        setCounsellorNotifications((prev) => [localItem, ...prev]);
        if (isCounsellor) {
          setCounsellorInbox((prev) => [localItem, ...prev]);
        }
        counsellorNotified = true;
        counsellorChannel = channel;
        showToast('Campus counsellor notified for early supportive follow-up.');
      } catch (error) {
        handleFirestoreError(error, OperationType.CREATE, `counsellor_notifications/${cnId}`);
      }
    }

    if (!evaluation.alertTriggered) {
      return { counsellorNotified, counsellorChannel };
    }

    // 2. Dispatch Early Risk Indicator Alert to 2 emergency contacts for elevated/high risk
    let deliveryChannel: 'sms_and_log' | 'logged_pending_sms' = 'logged_pending_sms';
    let messagePreview =
      `[ShellMate Early Support Alert] ${profile.fullName} completed ${game.code} (${evaluation.score}/${evaluation.maxScore}, ${evaluation.severityLabel}). Please check in warmly. 24/7 Helpline: 14416 / 988.`.slice(
        0,
        490,
      );

    try {
      const resp = await fetch('/api/alerts/notify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          studentName: profile.fullName,
          testCode: game.code,
          severityLabel: evaluation.severityLabel,
          score: evaluation.score,
          maxScore: evaluation.maxScore,
          contact1Name: profile.contact1Name,
          contact1Phone: profile.contact1Phone,
          contact2Name: profile.contact2Name,
          contact2Phone: profile.contact2Phone,
        }),
      });
      if (resp.ok) {
        const json = (await resp.json()) as {
          deliveryChannel?: 'sms_and_log' | 'logged_pending_sms';
          messagePreview?: string;
        };
        if (json.deliveryChannel) deliveryChannel = json.deliveryChannel;
        if (json.messagePreview) messagePreview = json.messagePreview.slice(0, 490);
      }
    } catch (err) {
      console.error('Alert endpoint unreachable:', err);
    }

    const alertId = makeDocId('al');
    const alertDoc = {
      id: alertId,
      uid: profile.uid,
      testCode: game.code,
      severityLabel: evaluation.severityLabel.slice(0, 80),
      score: evaluation.score,
      contact1Name: profile.contact1Name,
      contact1Phone: profile.contact1Phone,
      contact2Name: profile.contact2Name,
      contact2Phone: profile.contact2Phone,
      deliveryChannel,
      messagePreview,
      createdAt: serverTimestamp(),
    };
    try {
      await setDoc(doc(db, 'risk_alerts', alertId), alertDoc);
      setRiskAlerts((prev) => [{ ...alertDoc, createdAt: new Date() }, ...prev]);
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, `risk_alerts/${alertId}`);
    }

    return {
      alertChannel: deliveryChannel,
      messagePreview,
      counsellorNotified,
      counsellorChannel,
    };
  };

  const handleUpdateCounsellorNotification = async (
    notificationId: string,
    status: CounsellorAlertStatus,
    counsellorNote: string,
  ) => {
    try {
      await updateDoc(doc(db, 'counsellor_notifications', notificationId), {
        status,
        counsellorNote: counsellorNote.slice(0, 500),
        updatedAt: serverTimestamp(),
      });
      const patch = (item: CounsellorNotification) =>
        item.id === notificationId
          ? { ...item, status, counsellorNote: counsellorNote.slice(0, 500), updatedAt: new Date() }
          : item;
      setCounsellorInbox((prev) => prev.map(patch));
      setCounsellorNotifications((prev) => prev.map(patch));
      showToast(status === 'followed_up' ? 'Marked as followed up.' : 'Alert acknowledged.');
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `counsellor_notifications/${notificationId}`);
    }
  };

  const handleUnlockReward = async (item: RewardItem) => {
    if (!profile || profile.pearls < item.cost) return;
    const nextPearls = profile.pearls - item.cost;
    const nextRewards = Array.from(new Set([...profile.unlockedRewards, item.id])).slice(0, 20);
    try {
      await updateDoc(doc(db, 'students', profile.uid), {
        pearls: nextPearls,
        unlockedRewards: nextRewards,
        equippedAccessory: item.id,
        updatedAt: serverTimestamp(),
      });
      setProfile((p) =>
        p
          ? { ...p, pearls: nextPearls, unlockedRewards: nextRewards, equippedAccessory: item.id }
          : p,
      );
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `students/${profile.uid}`);
    }
  };

  const handleEquipReward = async (rewardId: string) => {
    if (!profile) return;
    try {
      await updateDoc(doc(db, 'students', profile.uid), {
        equippedAccessory: rewardId,
        updatedAt: serverTimestamp(),
      });
      setProfile((p) => (p ? { ...p, equippedAccessory: rewardId } : p));
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `students/${profile.uid}`);
    }
  };

  const handleSaveCheckIn = async (payload: {
    mood: number;
    stressLevel: number;
    energy: number;
    symptoms: string[];
    stressors: string[];
    note: string;
    avishReply: string;
  }) => {
    if (!profile) return;
    const id = makeDocId('ci');
    const dateKey = getTodayKey();
    const docData = {
      id,
      uid: profile.uid,
      dateKey,
      ...payload,
      createdAt: serverTimestamp(),
    };
    const isNewDay = profile.lastCheckInDate !== dateKey;
    const nextStreak = isNewDay ? profile.streakCount + 1 : profile.streakCount;
    const nextPearls = Math.min(1000000, profile.pearls + 15);
    try {
      await setDoc(doc(db, 'checkins', id), docData);
      await updateDoc(doc(db, 'students', profile.uid), {
        streakCount: nextStreak,
        lastCheckInDate: dateKey,
        pearls: nextPearls,
        updatedAt: serverTimestamp(),
      });
      setProfile((p) =>
        p ? { ...p, streakCount: nextStreak, lastCheckInDate: dateKey, pearls: nextPearls } : p,
      );
      setCheckIns((prev) => [{ ...docData, createdAt: new Date() }, ...prev]);
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, `checkins/${id}`);
    }
  };

  const handleRecordBurn = async () => {
    if (!profile) return;
    const nextBurn = profile.burnCount + 1;
    const nextPearls = Math.min(1000000, profile.pearls + 10);
    try {
      await updateDoc(doc(db, 'students', profile.uid), {
        burnCount: nextBurn,
        pearls: nextPearls,
        updatedAt: serverTimestamp(),
      });
      setProfile((p) => (p ? { ...p, burnCount: nextBurn, pearls: nextPearls } : p));
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `students/${profile.uid}`);
    }
  };

  const handleSaveWearable = async (payload: {
    deviceName: string;
    source: 'bluetooth' | 'tap' | 'manual';
    bpm: number;
    hrvMs: number;
    sleepHours: number;
    steps: number;
    stressIndex: number;
  }) => {
    if (!profile) return;
    const id = makeDocId('wr');
    const docData = {
      id,
      uid: profile.uid,
      ...payload,
      createdAt: serverTimestamp(),
    };
    try {
      await setDoc(doc(db, 'wearable_readings', id), docData);
      setWearables((prev) => [{ ...docData, createdAt: new Date() }, ...prev]);
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, `wearable_readings/${id}`);
    }
  };

  const handleCreateMeetup = async (payload: {
    counsellorSpecialty: string;
    preferredDate: string;
    preferredSlot: string;
    mode: 'In-Person' | 'Video Call' | 'Phone Call';
    includeParents: boolean;
    parentName: string;
    parentPhone: string;
    shareSummaryOnly: boolean;
    studentNote: string;
  }) => {
    if (!profile) return;
    const id = makeDocId('mt');
    const docData = {
      id,
      uid: profile.uid,
      ...payload,
      status: 'requested' as const,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    try {
      await setDoc(doc(db, 'meetups', id), docData);
      setMeetups((prev) => [{ ...docData, createdAt: new Date(), updatedAt: new Date() }, ...prev]);
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, `meetups/${id}`);
    }
  };

  const handleCancelMeetup = async (meetupId: string) => {
    try {
      await updateDoc(doc(db, 'meetups', meetupId), {
        status: 'cancelled',
        updatedAt: serverTimestamp(),
      });
      setMeetups((prev) =>
        prev.map((m) => (m.id === meetupId ? { ...m, status: 'cancelled' } : m)),
      );
      showToast('Meetup cancelled.');
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `meetups/${meetupId}`);
    }
  };

  const handleUpdateProfile = async (updates: {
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
  }) => {
    if (!profile) return;
    try {
      await updateDoc(doc(db, 'students', profile.uid), {
        ...updates,
        updatedAt: serverTimestamp(),
      });
      setProfile((p) => (p ? { ...p, ...updates } : p));
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `students/${profile.uid}`);
    }
  };

  if (!authReady) {
    return (
      <div className="min-h-screen ocean-bg flex items-center justify-center p-6">
        <OceanBackground />
        <p className="text-sky-100/85 text-sm font-medium">Diving into ShellMate...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen relative text-sky-50">
      <OceanBackground />

      {toast && (
        <div className="fixed bottom-5 right-5 z-50 glass-panel-strong rounded-xl px-4 py-3 text-sm text-sky-50 border border-sky-300/35 shadow-xl animate-pop-in">
          {toast}
        </div>
      )}

      {page === 'register' && (
        <RegisterPage
          firebaseUser={firebaseUser}
          onGoogleSignIn={handleGoogleSignIn}
          onCompleteRegistration={handleCompleteRegistration}
          onGoToLogin={() => setPage('login')}
        />
      )}

      {page === 'login' && (
        <LoginPage
          justRegistered={justRegistered}
          firebaseUser={firebaseUser}
          hasProfile={Boolean(profile)}
          onLoginClick={handleLoginClick}
          onGoToRegister={() => setPage('register')}
        />
      )}

      {page === 'awareness' && profile && (
        <AwarenessPage
          profile={profile}
          onUpdateProgress={handleUpdateAwareness}
          onEnterHome={() => setPage('home')}
          onSignOut={() => void handleSignOut()}
        />
      )}

      {page === 'home' && profile && (
        <div className="min-h-screen flex flex-col">
          {/* 3-Zone Top Bar Contract */}
          <header className="sticky top-0 z-30 glass-panel-strong border-b border-sky-200/15">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
              <button
                type="button"
                onClick={() => setActiveTab('dashboard')}
                className="font-display text-lg font-bold tracking-tight text-white whitespace-nowrap shrink-0"
              >
                ShellMate
              </button>

              <nav className="hidden md:flex items-center gap-6 text-sm font-medium">
                {(
                  [
                    ['dashboard', 'Dashboard'],
                    ['games', 'Tests'],
                    ['streak', 'Streak'],
                    ['meetups', 'Meetups'],
                    ['wearable', 'Wearable'],
                    ...(isCounsellor ? ([['counsellor', 'Counsellor']] as const) : []),
                  ] as const
                ).map(([tab, label]) => {
                  const newAlerts =
                    tab === 'counsellor'
                      ? counsellorInbox.filter((n) => n.status === 'new').length
                      : 0;
                  return (
                    <button
                      key={tab}
                      type="button"
                      onClick={() => setActiveTab(tab)}
                      className={`whitespace-nowrap shrink-0 transition-colors pb-0.5 inline-flex items-center gap-1.5 ${
                        activeTab === tab
                          ? 'text-white border-b-2 border-sky-400'
                          : 'text-sky-200/75 hover:text-white'
                      }`}
                    >
                      {label}
                      {newAlerts > 0 && (
                        <span className="font-mono text-[11px] font-bold text-amber-200 tabular-nums">
                          ({newAlerts})
                        </span>
                      )}
                    </button>
                  );
                })}
              </nav>

              <button
                type="button"
                onClick={() => setActiveTab('profile')}
                className={`px-4 py-2 rounded-xl text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                  activeTab === 'profile'
                    ? 'bg-sky-300 text-slate-950'
                    : 'bg-sky-400 hover:bg-sky-300 text-slate-950'
                }`}
              >
                Profile
              </button>
            </div>

            {/* Compact mobile navigation row */}
            <div className="md:hidden flex items-center gap-4 overflow-x-auto px-4 pb-2.5 text-xs font-medium">
              {(
                [
                  ['dashboard', 'Dashboard'],
                  ['games', 'Tests'],
                  ['streak', 'Streak'],
                  ['meetups', 'Meetups'],
                  ['wearable', 'Wearable'],
                  ...(isCounsellor ? ([['counsellor', 'Counsellor']] as const) : []),
                ] as const
              ).map(([tab, label]) => {
                const newAlerts =
                  tab === 'counsellor'
                    ? counsellorInbox.filter((n) => n.status === 'new').length
                    : 0;
                return (
                  <button
                    key={tab}
                    type="button"
                    onClick={() => setActiveTab(tab)}
                    className={`whitespace-nowrap shrink-0 pb-0.5 ${
                      activeTab === tab
                        ? 'text-white border-b border-sky-400'
                        : 'text-sky-200/75'
                    }`}
                  >
                    {label}
                    {newAlerts > 0 ? ` (${newAlerts})` : ''}
                  </button>
                );
              })}
            </div>
          </header>

          <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
            {activeTab === 'dashboard' && (
              <DashboardView
                profile={profile}
                assessments={assessments}
                checkIns={checkIns}
                wearables={wearables}
                riskAlerts={riskAlerts}
                counsellorNotifications={counsellorNotifications}
                onNavigate={setActiveTab}
                onLaunchGame={setActiveGame}
              />
            )}
            {activeTab === 'games' && (
              <GameArcade
                profile={profile}
                assessments={assessments}
                onPlayGame={setActiveGame}
                onUnlockReward={handleUnlockReward}
                onEquipReward={handleEquipReward}
              />
            )}
            {activeTab === 'streak' && (
              <StreakJournalView
                profile={profile}
                checkIns={checkIns}
                onSaveCheckIn={handleSaveCheckIn}
                onRecordBurn={handleRecordBurn}
              />
            )}
            {activeTab === 'meetups' && (
              <MeetupsView
                profile={profile}
                meetups={meetups}
                onCreateMeetup={handleCreateMeetup}
                onCancelMeetup={handleCancelMeetup}
              />
            )}
            {activeTab === 'wearable' && (
              <WearableView
                wearables={wearables}
                onSaveReading={handleSaveWearable}
              />
            )}
            {activeTab === 'counsellor' && isCounsellor && (
              <CounsellorDeskView
                notifications={counsellorInbox}
                loading={loadingInbox}
                externalChannels={externalChannels}
                onRefresh={loadCounsellorInbox}
                onUpdateNotification={handleUpdateCounsellorNotification}
              />
            )}
            {activeTab === 'profile' && (
              <ProfileView
                profile={profile}
                onUpdateProfile={handleUpdateProfile}
                onSignOut={() => void handleSignOut()}
              />
            )}
          </main>

          <footer className="max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 border-t border-sky-200/10 flex flex-wrap items-center justify-between gap-3 text-xs text-sky-200/65">
            <span>ShellMate · Early Identification & Care for College Students</span>
            <button
              type="button"
              onClick={() => setPage('awareness')}
              className="text-sky-300 hover:text-white underline-offset-4 hover:underline"
            >
              Revisit Awareness Videos & Seminar
            </button>
          </footer>
        </div>
      )}

      {/* Fallback guard if somehow on awareness/home without profile */}
      {(page === 'awareness' || page === 'home') && !profile && (
        <LoginPage
          firebaseUser={firebaseUser}
          hasProfile={false}
          onLoginClick={handleLoginClick}
          onGoToRegister={() => setPage('register')}
        />
      )}

      {/* Active interactive ocean assessment game modal */}
      {activeGame && profile && (
        <GamePlayerModal
          game={activeGame}
          profile={profile}
          onClose={() => setActiveGame(null)}
          onSaveResult={handleSaveGameResult}
          onOpenMeetup={() => setActiveTab('meetups')}
        />
      )}
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <MindSeaApp />
    </ErrorBoundary>
  );
}
