export interface AwarenessModule {
  id: 'video1' | 'video2' | 'seminar';
  type: 'Video 1' | 'Video 2' | 'Seminar';
  title: string;
  source: string;
  duration: string;
  youtubeId: string;
  watchUrl: string;
  summary: string;
  takeaways: string[];
  checkpointQuestion: string;
  checkpointOptions: string[];
  correctIndex: number;
}

export const AWARENESS_MODULES: AwarenessModule[] = [
  {
    id: 'video1',
    type: 'Video 1',
    title: 'Understanding Anxiety & Stress Responses',
    source: 'CrashCourse Psychology #29',
    duration: '11 min',
    youtubeId: 'aX7jnVXXG5o',
    watchUrl: 'https://www.youtube.com/watch?v=aX7jnVXXG5o',
    summary:
      'Breaks down how anxiety shows up in body and mind, why exam pressure triggers the fight-or-flight loop, and when everyday worry deserves early support.',
    takeaways: [
      'Physical signs like racing heart or tense shoulders are real stress responses.',
      'Noticing worry loops early prevents them from turning into chronic burnout.',
      'Structured routines and grounding breaths calm the nervous system faster than avoidance.',
    ],
    checkpointQuestion: 'When does everyday college anxiety benefit most from early support?',
    checkpointOptions: [
      'Only after failing a final exam',
      'When worry becomes persistent and starts affecting sleep, focus, or daily joy',
      'Never—students should always push through alone',
    ],
    correctIndex: 1,
  },
  {
    id: 'video2',
    type: 'Video 2',
    title: 'Understanding Depression & Mood Changes',
    source: 'CrashCourse Psychology #30',
    duration: '11 min',
    youtubeId: 'ZwMlHkWKDwM',
    watchUrl: 'https://www.youtube.com/watch?v=ZwMlHkWKDwM',
    summary:
      'Explores mood disorders, biological and environmental stressors, and why emotional numbness or exhaustion is a health signal—not laziness.',
    takeaways: [
      'Low energy, appetite shifts, and losing interest in hobbies are key early indicators.',
      'Depression responds well to early counselling, lifestyle anchors, and trusted social support.',
      'Checking in regularly (like PHQ-9) helps spot quiet changes before a crisis.',
    ],
    checkpointQuestion: 'Which of these is a common early warning sign of low mood?',
    checkpointOptions: [
      'Losing interest in hobbies and feeling exhausted despite resting',
      'Feeling proud after completing a tough assignment',
      'Sleeping steadily for 8 hours every night',
    ],
    correctIndex: 0,
  },
  {
    id: 'seminar',
    type: 'Seminar',
    title: 'Mental Health & Wellness at College Today',
    source: 'Harvard Graduate School of Education — Education Now Seminar',
    duration: '30 min seminar',
    youtubeId: 'yZsF1paN71c',
    watchUrl: 'https://www.youtube.com/watch?v=yZsF1paN71c',
    summary:
      'A university panel seminar discussing campus pressures, financial and family expectations, building belonging, and how counsellors and families can collaborate early.',
    takeaways: [
      'Academic pressure, family expectations, and financial worry are top undergraduate stressors.',
      'Shared conversations involving students, counsellors, and parents reduce stigma quickly.',
      'Combining regular self-screenings with wearable rest cues supports proactive campus care.',
    ],
    checkpointQuestion: 'Why does ShellMate offer optional counsellor + parent meetups?',
    checkpointOptions: [
      'To share every private burn journal note without permission',
      'To bridge understanding and build a calm support circle around the student',
      'To replace all professional mental health support',
    ],
    correctIndex: 1,
  },
];
