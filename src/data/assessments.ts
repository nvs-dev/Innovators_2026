import { AssessmentSeverity, TestCode } from '../types';

export interface TestOption {
  label: string;
  value: number;
}

export interface TestQuestion {
  prompt: string;
  hint: string;
  options: TestOption[];
  reverseScored?: boolean;
  criticalIfPositive?: boolean;
}

export interface BigFiveTraitScore {
  trait: string;
  score: number; // 1.0 - 7.0
  description: string;
}

export interface ScoreEvaluation {
  score: number;
  maxScore: number;
  stressPercent: number;
  severity: AssessmentSeverity;
  severityLabel: string;
  alertTriggered: boolean;
  summary: string;
  bigFive?: BigFiveTraitScore[];
}

export interface AssessmentDef {
  code: TestCode;
  title: string;
  category: 'clinical' | 'wellbeing';
  focus: string;
  description: string;
  duration: string;
  pearlsReward: number;
  questions: TestQuestion[];
  evaluate: (answers: number[]) => ScoreEvaluation;
}

export type AssessmentGameDef = AssessmentDef;

export interface RewardItem {
  id: string;
  title: string;
  description: string;
  cost: number;
  accessoryLabel: string;
}

const FREQ_4: TestOption[] = [
  { label: 'Not at all', value: 0 },
  { label: 'Several days', value: 1 },
  { label: 'More than half the days', value: 2 },
  { label: 'Nearly every day', value: 3 },
];

const PSS_5: TestOption[] = [
  { label: 'Never', value: 0 },
  { label: 'Almost never', value: 1 },
  { label: 'Sometimes', value: 2 },
  { label: 'Fairly often', value: 3 },
  { label: 'Very often', value: 4 },
];

const PTQ_5: TestOption[] = [
  { label: 'Never', value: 0 },
  { label: 'Rarely', value: 1 },
  { label: 'Sometimes', value: 2 },
  { label: 'Often', value: 3 },
  { label: 'Almost always', value: 4 },
];

const HIT6_5: TestOption[] = [
  { label: 'Never', value: 6 },
  { label: 'Rarely', value: 8 },
  { label: 'Sometimes', value: 10 },
  { label: 'Very often', value: 11 },
  { label: 'Always', value: 13 },
];

const WELLBEING_4: TestOption[] = [
  { label: 'Rarely true', value: 1 },
  { label: 'Sometimes true', value: 2 },
  { label: 'Often true', value: 3 },
  { label: 'Almost always true', value: 4 },
];

const TIPI_7: TestOption[] = [
  { label: 'Disagree strongly', value: 1 },
  { label: 'Disagree moderately', value: 2 },
  { label: 'Disagree a little', value: 3 },
  { label: 'Neither agree nor disagree', value: 4 },
  { label: 'Agree a little', value: 5 },
  { label: 'Agree moderately', value: 6 },
  { label: 'Agree strongly', value: 7 },
];

function evalStandardClinical(
  code: string,
  score: number,
  maxScore: number,
  mildAt: number,
  modAt: number,
  elevAt: number,
  highAt: number,
  criticalHit = false,
): ScoreEvaluation {
  const stressPercent = Math.min(100, Math.round((score / maxScore) * 100));
  if (criticalHit || score >= highAt) {
    return {
      score,
      maxScore,
      stressPercent: Math.max(stressPercent, criticalHit ? 92 : stressPercent),
      severity: 'high',
      severityLabel: 'High Support Needed',
      alertTriggered: true,
      summary: criticalHit
        ? `A safety-sensitive response appeared in ${code}. Reaching out early matters—your care team and emergency contacts are notified for warm support.`
        : `Your ${code} score indicates high distress right now. We recommend talking with a campus counsellor and alerting your trusted support contacts.`,
    };
  }
  if (score >= elevAt) {
    return {
      score,
      maxScore,
      stressPercent,
      severity: 'elevated',
      severityLabel: 'Elevated Risk',
      alertTriggered: true,
      summary: `Your ${code} screening signals elevated pressure. Early care makes a real difference—consider scheduling a counsellor meetup this week.`,
    };
  }
  if (score >= modAt) {
    return {
      score,
      maxScore,
      stressPercent,
      severity: 'moderate',
      severityLabel: 'Moderate',
      alertTriggered: false,
      summary: `Moderate levels noticed on ${code}. Daily breathing streaks, sleep resets, and talking with a mentor can help ease the strain.`,
    };
  }
  if (score >= mildAt) {
    return {
      score,
      maxScore,
      stressPercent,
      severity: 'mild',
      severityLabel: 'Mild',
      alertTriggered: false,
      summary: `Mild signs detected on ${code}. Keep steady routines and check in with Shelly daily to track changes early.`,
    };
  }
  return {
    score,
    maxScore,
    stressPercent,
    severity: 'minimal',
    severityLabel: 'Minimal / Balanced',
    alertTriggered: false,
    summary: `Low symptom score on ${code}. Keep nurturing your sleep, study rhythm, and friendships.`,
  };
}

function evalHit6(answers: number[]): ScoreEvaluation {
  const score = answers.reduce((s, v) => s + v, 0);
  const stressPercent = Math.max(0, Math.min(100, Math.round(((score - 36) / (78 - 36)) * 100)));
  if (score >= 68) {
    return {
      score,
      maxScore: 78,
      stressPercent,
      severity: 'high',
      severityLabel: 'Severe Impact',
      alertTriggered: true,
      summary:
        'Headaches or migraines appear to be severely disrupting your daily college life. Please schedule a medical evaluation and consider a rest plan with your counsellor.',
    };
  }
  if (score >= 60) {
    return {
      score,
      maxScore: 78,
      stressPercent,
      severity: 'elevated',
      severityLabel: 'Severe Impact',
      alertTriggered: true,
      summary:
        'Your HIT-6 score (60+) indicates severe headache impact on focus and energy. Checking in with a doctor, tracking sleep, and hydrating consistently can help.',
    };
  }
  if (score >= 56) {
    return {
      score,
      maxScore: 78,
      stressPercent,
      severity: 'moderate',
      severityLabel: 'Substantial Impact',
      alertTriggered: false,
      summary:
        'Headaches are having a substantial impact on your week. Look out for stress, dehydration, screen strain, and irregular sleep triggers.',
    };
  }
  if (score >= 50) {
    return {
      score,
      maxScore: 78,
      stressPercent,
      severity: 'mild',
      severityLabel: 'Some Impact',
      alertTriggered: false,
      summary:
        'Some headache impact noted. Tracking rest and stress patterns in your daily check-in can reveal early triggers.',
    };
  }
  return {
    score,
    maxScore: 78,
    stressPercent,
    severity: 'minimal',
    severityLabel: 'Little or No Impact',
    alertTriggered: false,
    summary: 'Headaches appear to have little or no impact on your daily college routine right now.',
  };
}

function evalWellbeing(name: string, answers: number[]): ScoreEvaluation {
  const score = answers.reduce((sum, v) => sum + v, 0);
  const maxScore = answers.length * 4;
  const pct = Math.round((score / maxScore) * 100);
  const stressPercent = Math.max(0, 100 - pct);
  if (pct >= 75) {
    return {
      score,
      maxScore,
      stressPercent,
      severity: 'strength',
      severityLabel: 'Strong Foundation',
      alertTriggered: false,
      summary: `Your ${name} score is strong (${pct}%). Use these steady habits to support busier exam weeks.`,
    };
  }
  if (pct >= 52) {
    return {
      score,
      maxScore,
      stressPercent,
      severity: 'mild',
      severityLabel: 'Steady & Growing',
      alertTriggered: false,
      summary: `${name} is balanced (${pct}%) with room for a few small weekly improvements.`,
    };
  }
  return {
    score,
    maxScore,
    stressPercent,
    severity: 'moderate',
    severityLabel: 'Needs Attention',
    alertTriggered: false,
    summary: `${name} looks stretched right now (${pct}%). Try one small reset habit this week or speak with a campus counsellor.`,
  };
}

function evalTipi(answers: number[]): ScoreEvaluation {
  const rev = (val: number) => 8 - val;
  const extraversion = Number((((answers[0] ?? 4) + rev(answers[5] ?? 4)) / 2).toFixed(1));
  const agreeableness = Number(((rev(answers[1] ?? 4) + (answers[6] ?? 4)) / 2).toFixed(1));
  const conscientiousness = Number((((answers[2] ?? 4) + rev(answers[7] ?? 4)) / 2).toFixed(1));
  const emotionalStability = Number(((rev(answers[3] ?? 4) + (answers[8] ?? 4)) / 2).toFixed(1));
  const openness = Number((((answers[4] ?? 4) + rev(answers[9] ?? 4)) / 2).toFixed(1));

  const bigFive: BigFiveTraitScore[] = [
    {
      trait: 'Extraversion',
      score: extraversion,
      description:
        extraversion >= 4.5
          ? 'Energized by people, lively spaces, and group ideas.'
          : 'Recharges best in calm, smaller circles and solo time.',
    },
    {
      trait: 'Agreeableness',
      score: agreeableness,
      description:
        agreeableness >= 4.5
          ? 'Warm, cooperative, and tuned in to others.'
          : 'Direct, independent thinker who values honesty.',
    },
    {
      trait: 'Conscientiousness',
      score: conscientiousness,
      description:
        conscientiousness >= 4.5
          ? 'Structured, dependable, and goal-oriented.'
          : 'Flexible, spontaneous, and adapts on the fly.',
    },
    {
      trait: 'Emotional Stability',
      score: emotionalStability,
      description:
        emotionalStability >= 4.5
          ? 'Steady under pressure and quick to bounce back.'
          : 'Feels stress deeply—benefits from gentle calming routines.',
    },
    {
      trait: 'Openness',
      score: openness,
      description:
        openness >= 4.5
          ? 'Curious, creative, and drawn to fresh experiences.'
          : 'Practical, grounded, and values proven routines.',
    },
  ];

  const sorted = [...bigFive].sort((a, b) => b.score - a.score);
  const topTrait = sorted[0];
  const avg = Number(
    (bigFive.reduce((s, t) => s + t.score, 0) / bigFive.length).toFixed(1),
  );
  const summary = `Rough Big Five profile: E ${extraversion} · A ${agreeableness} · C ${conscientiousness} · ES ${emotionalStability} · O ${openness}. Top trait: ${topTrait.trait}.`;

  return {
    score: Math.round(avg * 10),
    maxScore: 70,
    stressPercent: Math.round(((7 - emotionalStability) / 6) * 100),
    severity: 'strength',
    severityLabel: `Top Trait: ${topTrait.trait}`,
    alertTriggered: false,
    summary,
    bigFive,
  };
}

export const ASSESSMENT_GAMES: AssessmentDef[] = [
  {
    code: 'PHQ-9',
    title: 'PHQ-9 Depression Screening',
    category: 'clinical',
    focus: 'Mood & Energy',
    description: 'Standard 9-item questionnaire screening for low mood, fatigue, and loss of interest over the past 2 weeks.',
    duration: '3 min',
    pearlsReward: 45,
    questions: [
      { prompt: 'Little interest or pleasure in doing things you normally enjoy', hint: 'Classes, hobbies, or spending time with friends', options: FREQ_4 },
      { prompt: 'Feeling down, heavy-hearted, or hopeless', hint: 'Moments when the week feels unusually dim', options: FREQ_4 },
      { prompt: 'Trouble falling or staying asleep, or sleeping too much', hint: 'Late-night scrolling or struggling to wake up', options: FREQ_4 },
      { prompt: 'Feeling tired or having very little energy', hint: 'Even after resting or finishing light tasks', options: FREQ_4 },
      { prompt: 'Poor appetite or overeating compared to your usual rhythm', hint: 'Skipping meals around exams or stress eating', options: FREQ_4 },
      { prompt: 'Feeling bad about yourself or that you let family or yourself down', hint: 'Pressure from grades, money, or expectations', options: FREQ_4 },
      { prompt: 'Trouble concentrating on lectures, reading, or screens', hint: 'Re-reading lines or drifting off mid-task', options: FREQ_4 },
      { prompt: 'Moving or speaking noticeably slower, or feeling restless', hint: 'Fidgeting or feeling weighed down physically', options: FREQ_4 },
      {
        prompt: 'Thoughts that you would be better off not here or hurting yourself',
        hint: 'Honest answers connect you with caring support right away',
        options: FREQ_4,
        criticalIfPositive: true,
      },
    ],
    evaluate: (answers) => {
      const score = answers.reduce((s, v) => s + v, 0);
      const q9 = answers[8] ?? 0;
      return evalStandardClinical('PHQ-9', score, 27, 5, 10, 15, 20, q9 > 0);
    },
  },
  {
    code: 'GAD-7',
    title: 'GAD-7 Anxiety Screening',
    category: 'clinical',
    focus: 'Worry & Tension',
    description: 'Standard 7-item scale measuring anxiety, uncontrollable worry, and restlessness over the past 2 weeks.',
    duration: '2 min',
    pearlsReward: 40,
    questions: [
      { prompt: 'Feeling nervous, anxious, or on edge', hint: 'Ahead of deadlines, exams, or tough conversations', options: FREQ_4 },
      { prompt: 'Not being able to stop or control worrying', hint: 'Looping thoughts that keep restarting', options: FREQ_4 },
      { prompt: 'Worrying too much about different things', hint: 'Exams, placements, finances, or relationships', options: FREQ_4 },
      { prompt: 'Trouble relaxing even when you have free time', hint: 'Feeling guilty or tense during breaks', options: FREQ_4 },
      { prompt: 'Being so restless that it is hard to sit still', hint: 'Pacing, tapping, or constant mind racing', options: FREQ_4 },
      { prompt: 'Becoming easily annoyed or irritable', hint: 'Small delays or comments feeling sharper than usual', options: FREQ_4 },
      { prompt: 'Feeling afraid as if something awful might happen', hint: 'Sudden dread without a clear trigger', options: FREQ_4 },
    ],
    evaluate: (answers) => {
      const score = answers.reduce((s, v) => s + v, 0);
      return evalStandardClinical('GAD-7', score, 21, 5, 10, 15, 18);
    },
  },
  {
    code: 'PSS-10',
    title: 'PSS-10 Perceived Stress Scale',
    category: 'clinical',
    focus: 'Academic & Life Load',
    description: 'Validated 10-item measure of how unpredictable, overloaded, or manageable the past month has felt.',
    duration: '3 min',
    pearlsReward: 50,
    questions: [
      { prompt: 'Upset because something unexpected happened', hint: 'Sudden schedule shifts or surprise bills', options: PSS_5 },
      { prompt: 'Felt unable to control the important things in your life', hint: 'Outcomes outside your hands', options: PSS_5 },
      { prompt: 'Felt nervous and stressed out', hint: 'Physical or mental pressure build-up', options: PSS_5 },
      { prompt: 'Felt confident handling your personal problems', hint: 'Reverse-scored resilience item', options: PSS_5, reverseScored: true },
      { prompt: 'Felt things were going your way', hint: 'Reverse-scored momentum item', options: PSS_5, reverseScored: true },
      { prompt: 'Found you could not cope with everything you had to do', hint: 'Assignments, jobs, and family expectations', options: PSS_5 },
      { prompt: 'Been able to control irritations in your life', hint: 'Reverse-scored composure item', options: PSS_5, reverseScored: true },
      { prompt: 'Felt on top of things this past month', hint: 'Reverse-scored clarity item', options: PSS_5, reverseScored: true },
      { prompt: 'Angered by things outside your control', hint: 'Unfair pressure or delays', options: PSS_5 },
      { prompt: 'Felt difficulties piling up too high to overcome', hint: 'Feeling buried under tasks', options: PSS_5 },
    ],
    evaluate: (answers) => {
      const score = answers.reduce((s, v, idx) => {
        const rev = [3, 4, 6, 7].includes(idx);
        return s + (rev ? 4 - v : v);
      }, 0);
      return evalStandardClinical('PSS-10', score, 40, 10, 14, 27, 32);
    },
  },
  {
    code: 'PTQ',
    title: 'PTQ Overthinking & Rumination Scale',
    category: 'clinical',
    focus: 'Overthinking & Loops',
    description: 'Screens for early repetitive negative thinking, mental looping, and intrusive worry that drains focus.',
    duration: '2 min',
    pearlsReward: 35,
    questions: [
      { prompt: 'The same thoughts keep going through my mind again and again.', hint: 'Replaying conversations, mistakes, or "what-if" scenarios', options: PTQ_5 },
      { prompt: 'Thoughts intrude into my mind even when I try to focus on studies or rest.', hint: 'Hard to switch off during lectures or bedtime', options: PTQ_5 },
      { prompt: 'I get stuck on certain issues and cannot move on.', hint: 'Difficulty letting small setbacks go', options: PTQ_5 },
      { prompt: 'I keep asking myself questions without finding an answer.', hint: 'Analyzing without reaching a clear next step', options: PTQ_5 },
      { prompt: 'My thoughts take up all my attention and drain my energy.', hint: 'Mental exhaustion from thinking in circles', options: PTQ_5 },
      { prompt: 'I keep thinking about things in a way that feels unhelpful.', hint: 'Looping that increases worry rather than solving problems', options: PTQ_5 },
    ],
    evaluate: (answers) => {
      const score = answers.reduce((s, v) => s + v, 0);
      return evalStandardClinical('PTQ', score, 24, 6, 11, 16, 20);
    },
  },
  {
    code: 'HIT-6',
    title: 'HIT-6 Headache & Migraine Impact Test',
    category: 'clinical',
    focus: 'Migraine & Physical Strain',
    description: 'Measures how severely headaches or migraines affect your studying, focus, fatigue, and daily college routine (score 36–78).',
    duration: '2 min',
    pearlsReward: 35,
    questions: [
      { prompt: 'When you have headaches, how often is the pain severe?', hint: 'Throbbing, light/sound sensitivity, or intense pressure', options: HIT6_5 },
      { prompt: 'How often do headaches limit your ability to do usual daily activities?', hint: 'Classes, assignments, chores, or social plans', options: HIT6_5 },
      { prompt: 'When you have a headache, how often do you wish you could lie down?', hint: 'Needing a dark quiet break to recover', options: HIT6_5 },
      { prompt: 'In the past 4 weeks, how often have you felt too tired to work or study because of headaches?', hint: 'Energy drain linked to headache episodes', options: HIT6_5 },
      { prompt: 'In the past 4 weeks, how often have you felt fed up or irritated because of headaches?', hint: 'Frustration during exam or deadline weeks', options: HIT6_5 },
      { prompt: 'In the past 4 weeks, how often did headaches limit your ability to concentrate?', hint: 'Screen focus, lectures, or reading', options: HIT6_5 },
    ],
    evaluate: evalHit6,
  },
  {
    code: 'PHQ-4',
    title: 'PHQ-4 Quick Mood & Anxiety Check',
    category: 'clinical',
    focus: 'Rapid 1-Minute Screener',
    description: 'Brief 4-item check for early-stage anxiety and low mood symptoms over the past 2 weeks.',
    duration: '1 min',
    pearlsReward: 25,
    questions: [
      { prompt: 'Feeling nervous, anxious, or on edge', hint: 'Past 2 weeks', options: FREQ_4 },
      { prompt: 'Not being able to stop or control worrying', hint: 'Past 2 weeks', options: FREQ_4 },
      { prompt: 'Little interest or pleasure in doing things', hint: 'Past 2 weeks', options: FREQ_4 },
      { prompt: 'Feeling down, depressed, or hopeless', hint: 'Past 2 weeks', options: FREQ_4 },
    ],
    evaluate: (answers) => {
      const score = answers.reduce((s, v) => s + v, 0);
      return evalStandardClinical('PHQ-4', score, 12, 3, 6, 9, 10);
    },
  },
  {
    code: 'HADS',
    title: 'HADS Anxiety & Depression Scale',
    category: 'clinical',
    focus: 'Dual Emotion Check',
    description: 'Combined screening for everyday tension, restlessness, and enjoyment across campus life.',
    duration: '3 min',
    pearlsReward: 45,
    questions: [
      { prompt: 'I feel tense or wound up during college days', hint: 'Anxiety subscale', options: FREQ_4 },
      { prompt: 'I still enjoy the things I used to enjoy', hint: 'Depression subscale (reverse)', options: FREQ_4, reverseScored: true },
      { prompt: 'I get a frightened feeling as if something bad is about to happen', hint: 'Anxiety subscale', options: FREQ_4 },
      { prompt: 'I can laugh and see the funny side of things', hint: 'Depression subscale (reverse)', options: FREQ_4, reverseScored: true },
      { prompt: 'Worrying thoughts go through my mind', hint: 'Anxiety subscale', options: FREQ_4 },
      { prompt: 'I feel cheerful during the week', hint: 'Depression subscale (reverse)', options: FREQ_4, reverseScored: true },
      { prompt: 'I feel restless as if I have to be on the move', hint: 'Anxiety subscale', options: FREQ_4 },
      { prompt: 'I look forward with enjoyment to upcoming things', hint: 'Depression subscale (reverse)', options: FREQ_4, reverseScored: true },
    ],
    evaluate: (answers) => {
      const score = answers.reduce((s, v, idx) => {
        const rev = [1, 3, 5, 7].includes(idx);
        return s + (rev ? 3 - v : v);
      }, 0);
      return evalStandardClinical('HADS', score, 24, 6, 11, 16, 19);
    },
  },
  {
    code: 'ISI',
    title: 'ISI Insomnia Severity Index',
    category: 'clinical',
    focus: 'Sleep Quality & Rest',
    description: 'Assesses trouble falling asleep, waking at night, and daytime fatigue affecting classes.',
    duration: '2 min',
    pearlsReward: 35,
    questions: [
      { prompt: 'Difficulty falling asleep at night', hint: 'Lying awake thinking', options: PSS_5 },
      { prompt: 'Difficulty staying asleep through the night', hint: 'Waking up repeatedly', options: PSS_5 },
      { prompt: 'Problems waking up much too early', hint: 'Unable to drift back off', options: PSS_5 },
      { prompt: 'How dissatisfied are you with your current sleep pattern?', hint: 'Overall quality', options: PSS_5 },
      { prompt: 'How much does poor sleep interfere with studying or daily mood?', hint: 'Focus, fatigue, irritability', options: PSS_5 },
      { prompt: 'How worried or stressed are you about your sleep problem?', hint: 'Dreading bedtime', options: PSS_5 },
    ],
    evaluate: (answers) => {
      const score = answers.reduce((s, v) => s + v, 0);
      return evalStandardClinical('ISI', score, 24, 7, 13, 18, 21);
    },
  },
  {
    code: 'AUDIT-C',
    title: 'AUDIT-C Alcohol Use Screening',
    category: 'clinical',
    focus: 'Alcohol Safety Check',
    description: 'Confidential 3-item check assessing drinking frequency, quantity, and campus safety risk.',
    duration: '1 min',
    pearlsReward: 30,
    questions: [
      {
        prompt: 'How often do you have a drink containing alcohol?',
        hint: 'Private and non-judgmental',
        options: [
          { label: 'Never', value: 0 },
          { label: 'Monthly or less', value: 1 },
          { label: '2–4 times a month', value: 2 },
          { label: '2–3 times a week', value: 3 },
          { label: '4+ times a week', value: 4 },
        ],
      },
      {
        prompt: 'How many drinks do you have on a typical day when drinking?',
        hint: 'Standard serving size',
        options: [
          { label: '0 to 2 drinks', value: 0 },
          { label: '3 or 4 drinks', value: 1 },
          { label: '5 or 6 drinks', value: 2 },
          { label: '7 to 9 drinks', value: 3 },
          { label: '10 or more', value: 4 },
        ],
      },
      {
        prompt: 'How often do you have 6 or more drinks on one occasion?',
        hint: 'Past year',
        options: [
          { label: 'Never', value: 0 },
          { label: 'Less than monthly', value: 1 },
          { label: 'Monthly', value: 2 },
          { label: 'Weekly', value: 3 },
          { label: 'Daily or almost daily', value: 4 },
        ],
      },
    ],
    evaluate: (answers) => {
      const score = answers.reduce((s, v) => s + v, 0);
      return evalStandardClinical('AUDIT-C', score, 12, 2, 4, 6, 8);
    },
  },
  {
    code: 'C-SSRS',
    title: 'C-SSRS Safety Screening',
    category: 'clinical',
    focus: 'Suicide Risk & Crisis Care',
    description: 'Columbia-Suicide Severity Rating Scale. Positive answers trigger immediate care resources and emergency contact alerts.',
    duration: '1 min',
    pearlsReward: 40,
    questions: [
      {
        prompt: 'In the past month, have you wished you were dead or could go to sleep and not wake up?',
        hint: 'You are not alone here',
        options: [
          { label: 'No', value: 0 },
          { label: 'Yes', value: 1 },
        ],
        criticalIfPositive: true,
      },
      {
        prompt: 'In the past month, have you had any thoughts of hurting or killing yourself?',
        hint: 'Connects you immediately to supportive help',
        options: [
          { label: 'No', value: 0 },
          { label: 'Yes', value: 2 },
        ],
        criticalIfPositive: true,
      },
      {
        prompt: 'Have you thought about how you might do this or started making any plan?',
        hint: '24/7 crisis support is available right now',
        options: [
          { label: 'No', value: 0 },
          { label: 'Yes', value: 3 },
        ],
        criticalIfPositive: true,
      },
      {
        prompt: 'In the past 3 months, have you taken any action toward ending your life?',
        hint: 'Your emergency contacts will be notified with care',
        options: [
          { label: 'No', value: 0 },
          { label: 'Yes', value: 4 },
        ],
        criticalIfPositive: true,
      },
    ],
    evaluate: (answers) => {
      const score = answers.reduce((s, v) => s + v, 0);
      return evalStandardClinical('C-SSRS', score, 10, 1, 1, 1, 1, score > 0);
    },
  },
  // Personality & Holistic Wellbeing Assessments
  {
    code: 'TIPI',
    title: 'Big Five Personality (10-Item TIPI)',
    category: 'wellbeing',
    focus: 'Personality Estimation',
    description: 'Short 10-item Ten-Item Personality Inventory estimating Extraversion, Agreeableness, Conscientiousness, Emotional Stability, and Openness.',
    duration: '2 min',
    pearlsReward: 40,
    questions: [
      { prompt: 'I see myself as: Extraverted, enthusiastic.', hint: 'Item 1 of 10 · Extraversion', options: TIPI_7 },
      { prompt: 'I see myself as: Critical, quarrelsome.', hint: 'Item 2 of 10 · Agreeableness (reverse)', options: TIPI_7, reverseScored: true },
      { prompt: 'I see myself as: Dependable, self-disciplined.', hint: 'Item 3 of 10 · Conscientiousness', options: TIPI_7 },
      { prompt: 'I see myself as: Anxious, easily upset.', hint: 'Item 4 of 10 · Emotional Stability (reverse)', options: TIPI_7, reverseScored: true },
      { prompt: 'I see myself as: Open to new experiences, complex.', hint: 'Item 5 of 10 · Openness', options: TIPI_7 },
      { prompt: 'I see myself as: Reserved, quiet.', hint: 'Item 6 of 10 · Extraversion (reverse)', options: TIPI_7, reverseScored: true },
      { prompt: 'I see myself as: Sympathetic, warm.', hint: 'Item 7 of 10 · Agreeableness', options: TIPI_7 },
      { prompt: 'I see myself as: Disorganized, careless.', hint: 'Item 8 of 10 · Conscientiousness (reverse)', options: TIPI_7, reverseScored: true },
      { prompt: 'I see myself as: Calm, emotionally stable.', hint: 'Item 9 of 10 · Emotional Stability', options: TIPI_7 },
      { prompt: 'I see myself as: Conventional, uncreative.', hint: 'Item 10 of 10 · Openness (reverse)', options: TIPI_7, reverseScored: true },
    ],
    evaluate: evalTipi,
  },
  {
    code: 'MI',
    title: 'Multiple Intelligence Assessment',
    category: 'wellbeing',
    focus: 'Personal Strengths',
    description: 'Identifies how you naturally learn, reason, communicate, and solve problems.',
    duration: '2 min',
    pearlsReward: 35,
    questions: [
      { prompt: 'I enjoy spotting logical patterns, solving puzzles, or working with numbers', hint: 'Logical-mathematical', options: WELLBEING_4 },
      { prompt: 'I learn well through stories, writing, debates, or explaining ideas aloud', hint: 'Linguistic', options: WELLBEING_4 },
      { prompt: 'Music, rhythm, or background soundscapes help me process feelings and focus', hint: 'Musical', options: WELLBEING_4 },
      { prompt: 'I notice diagrams, colors, maps, and mental pictures easily', hint: 'Visual-spatial', options: WELLBEING_4 },
      { prompt: 'I energize myself by understanding others and collaborating in teams', hint: 'Interpersonal', options: WELLBEING_4 },
      { prompt: 'Quiet reflection helps me understand my own motivations clearly', hint: 'Intrapersonal', options: WELLBEING_4 },
    ],
    evaluate: (answers) => evalWellbeing('Multiple Intelligence', answers),
  },
  {
    code: 'BEHAVIORAL',
    title: 'Behavioral Indicators Check',
    category: 'wellbeing',
    focus: 'Daily Routines',
    description: 'Reviews study consistency, screen habits, basic self-care, and reaching out for support.',
    duration: '2 min',
    pearlsReward: 30,
    questions: [
      { prompt: 'I start my assignments before the last-minute panic sets in', hint: 'Time rhythm', options: WELLBEING_4 },
      { prompt: 'I take breaks from social media or late-night doomscrolling when stressed', hint: 'Digital balance', options: WELLBEING_4 },
      { prompt: 'I stick to basic meals, hydration, and hygiene even during exam weeks', hint: 'Daily care', options: WELLBEING_4 },
      { prompt: 'I reach out to a friend or mentor instead of withdrawing completely', hint: 'Support habit', options: WELLBEING_4 },
    ],
    evaluate: (answers) => evalWellbeing('Behavioral Indicators', answers),
  },
  {
    code: 'EMOTIONAL',
    title: 'Emotional Wellbeing Assessment',
    category: 'wellbeing',
    focus: 'Self-Regulation',
    description: 'Checks emotional clarity, healthy calming strategies, self-compassion, and optimism.',
    duration: '2 min',
    pearlsReward: 30,
    questions: [
      { prompt: 'I can name what I am feeling instead of just feeling numb or overwhelmed', hint: 'Emotional clarity', options: WELLBEING_4 },
      { prompt: 'When I feel upset, I have healthy ways to calm my body down', hint: 'Breathing, music, walking', options: WELLBEING_4 },
      { prompt: 'I speak to myself kindly when I make a mistake on an exam or project', hint: 'Self-compassion', options: WELLBEING_4 },
      { prompt: 'I feel hopeful about good moments still ahead this semester', hint: 'Optimism', options: WELLBEING_4 },
    ],
    evaluate: (answers) => evalWellbeing('Emotional Wellbeing', answers),
  },
  {
    code: 'ACADEMIC',
    title: 'Academic Wellbeing Assessment',
    category: 'wellbeing',
    focus: 'Exams & Career Readiness',
    description: 'Evaluates workload balance, internship/job confidence, and comfort asking professors for help.',
    duration: '2 min',
    pearlsReward: 30,
    questions: [
      { prompt: 'I feel my workload is manageable with my current study plan', hint: 'Course pacing', options: WELLBEING_4 },
      { prompt: 'I feel reasonably confident about my career or internship path', hint: 'Job readiness', options: WELLBEING_4 },
      { prompt: 'I feel comfortable asking professors or peers when I get stuck', hint: 'Academic help-seeking', options: WELLBEING_4 },
      { prompt: 'I can rest after exams without constant guilt or comparison', hint: 'Healthy ambition', options: WELLBEING_4 },
    ],
    evaluate: (answers) => evalWellbeing('Academic Wellbeing', answers),
  },
  {
    code: 'SOCIAL',
    title: 'Social Wellbeing Assessment',
    category: 'wellbeing',
    focus: 'Relationships & Peers',
    description: 'Assesses trusted connections, healthy boundaries, campus belonging, and conflict skills.',
    duration: '2 min',
    pearlsReward: 30,
    questions: [
      { prompt: 'I have at least one friend or family member I can talk to openly', hint: 'Safe connection', options: WELLBEING_4 },
      { prompt: 'My close relationships feel respectful rather than draining or controlling', hint: 'Healthy boundaries', options: WELLBEING_4 },
      { prompt: 'I feel I belong in at least one group, club, or circle at college', hint: 'Campus belonging', options: WELLBEING_4 },
      { prompt: 'I can communicate disagreements calmly without bottling them up', hint: 'Relationship care', options: WELLBEING_4 },
    ],
    evaluate: (answers) => evalWellbeing('Social Wellbeing', answers),
  },
  {
    code: 'PHYSICAL',
    title: 'Physical Wellbeing Assessment',
    category: 'wellbeing',
    focus: 'Body, Sleep & Stamina',
    description: 'Covers sleep duration, weekly movement, regular meals, hydration, and daylight.',
    duration: '2 min',
    pearlsReward: 30,
    questions: [
      { prompt: 'I get 7 or more hours of sleep on most weeknights', hint: 'Restorative rest', options: WELLBEING_4 },
      { prompt: 'I move my body (walk, stretch, sport) at least 3 days a week', hint: 'Movement', options: WELLBEING_4 },
      { prompt: 'I drink enough water and eat regular balanced meals', hint: 'Energy fuel', options: WELLBEING_4 },
      { prompt: 'I spend a few minutes outdoors in daylight most days', hint: 'Circadian anchor', options: WELLBEING_4 },
    ],
    evaluate: (answers) => evalWellbeing('Physical Wellbeing', answers),
  },
  {
    code: 'ENVIRONMENT',
    title: 'College Environment Assessment',
    category: 'wellbeing',
    focus: 'Campus Culture & Finance',
    description: 'Checks living/study space comfort, counselling access, financial stress, and peer atmosphere.',
    duration: '2 min',
    pearlsReward: 30,
    questions: [
      { prompt: 'My hostel/home study space feels safe and reasonably calm', hint: 'Living space', options: WELLBEING_4 },
      { prompt: 'I know where to find campus counselling or mentorship if needed', hint: 'Support access', options: WELLBEING_4 },
      { prompt: 'I feel I can handle financial stress using available plans or family communication', hint: 'Financial stability', options: WELLBEING_4 },
      { prompt: 'My college peer environment feels encouraging rather than harshly competitive', hint: 'Campus culture', options: WELLBEING_4 },
    ],
    evaluate: (answers) => evalWellbeing('College Environment', answers),
  },
];

export const REWARD_SHOP_ITEMS: RewardItem[] = [
  {
    id: 'aqua_shades',
    title: 'Aqua Mirror Shades',
    description: 'Upgrades Shelly with reflective deep-sea shades badge on your profile.',
    cost: 60,
    accessoryLabel: 'Aqua Shades',
  },
  {
    id: 'golden_shell',
    title: 'Golden Coral Shell',
    description: 'Unlocks a shimmering gold aura around Shelly on your profile.',
    cost: 120,
    accessoryLabel: 'Golden Aura',
  },
  {
    id: 'star_compass',
    title: 'Navigator Star Pin',
    description: 'Celebrates consistent weekly screenings and steady check-in streaks.',
    cost: 180,
    accessoryLabel: 'Star Navigator',
  },
  {
    id: 'calm_lantern',
    title: 'Moonlit Calm Lantern',
    description: 'Equips Shelly with a serene lantern emblem for late-night rest.',
    cost: 240,
    accessoryLabel: 'Night Lantern',
  },
];
