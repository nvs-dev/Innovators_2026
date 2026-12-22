import { GoogleGenAI } from '@google/genai';
import dotenv from 'dotenv';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { z } from 'zod';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';

app.use(express.json({ limit: '64kb' }));

// Shared Gemini client (server-side only)
const geminiApiKey = process.env.GEMINI_API_KEY;
const ai = geminiApiKey
  ? new GoogleGenAI({
      apiKey: geminiApiKey,
      httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
    })
  : null;

const VALID_TEST_CODES = [
  'PHQ-9',
  'GAD-7',
  'PSS-10',
  'PHQ-4',
  'HADS',
  'ISI',
  'AUDIT-C',
  'C-SSRS',
  'PTQ',
  'HIT-6',
  'TIPI',
  'MI',
  'BEHAVIORAL',
  'EMOTIONAL',
  'ACADEMIC',
  'SOCIAL',
  'PHYSICAL',
  'ENVIRONMENT',
] as const;

const chatSchema = z.object({
  studentName: z.string().max(100).optional(),
  primaryStressors: z.array(z.string().max(60)).max(6).optional(),
  messages: z
    .array(
      z.object({
        role: z.enum(['user', 'assistant']),
        text: z.string().min(1).max(800),
      }),
    )
    .min(1)
    .max(16),
});

const TEST_CATALOG_PROMPT = `Available screening and wellbeing tests in ShellMate (ONLY recommend exact codes from this list):
- PHQ-9: Depression / low mood, loss of interest, fatigue, hopelessness over past 2 weeks
- GAD-7: Anxiety, racing worry, nervousness, restlessness, irritability over past 2 weeks
- PSS-10: Perceived stress, academic/exam/job overload, feeling unable to cope over past month
- PTQ: Overthinking & rumination — repetitive negative thoughts, mental looping, getting stuck
- HIT-6: Headache & migraine impact test — severe headaches affecting focus, energy, and daily classes (always suggest a doctor check-up for recurring physical headaches)
- PHQ-4: Quick 1-minute mood & anxiety snapshot
- HADS: Combined anxiety and depression check
- ISI: Insomnia Severity Index — trouble falling/staying asleep, early waking, daytime tiredness
- AUDIT-C: Alcohol use & campus drinking habits safety check
- C-SSRS: Safety screening if user expresses thoughts of self-harm, wanting to disappear, or feeling hopeless about living
- TIPI: Short 10-item Big Five personality estimation (Extraversion, Agreeableness, Conscientiousness, Emotional Stability, Openness)
- MI: Multiple Intelligence — personal learning strengths
- BEHAVIORAL: Daily habits, procrastination, phone/doomscrolling balance
- EMOTIONAL: Self-regulation, emotional awareness, self-kindness
- ACADEMIC: Exam load, internship/job stress, asking for help
- SOCIAL: Relationships, peer trust, belonging, boundaries
- PHYSICAL: Sleep routine, movement, hydration, daylight
- ENVIRONMENT: Campus culture, hostel/study space, financial stress`;

const SHELL_SYSTEM_INSTRUCTION = `You are Shelly, the warm, empathetic blue tortoise companion inside ShellMate — a college student mental health early-identification web app.
Never mention any previous or unrelated app names. Always call the app ShellMate.
Your job is to listen kindly to what the undergraduate student is sharing and recommend 1 to 3 of the most relevant screening tests from the ShellMate catalog so they know which test to take first.
Rules:
1. Keep "reply" concise (2–4 gentle, human sentences), validating their feelings without diagnosing them clinically.
2. Always include 1 to 3 exact codes in "recommendedTests" with a brief, clear 1-line "reason" tailored to what the student said.
3. If the student mentions wanting to disappear, hurt themselves, hopelessness about living, or suicide, set "needsUrgentCare" to true, include "C-SSRS" as the first recommendation, and warmly mention 24/7 helplines (Tele-MANAS 14416, iCall 9152987821, 988).
4. If the student mentions overthinking, looping thoughts, or rumination, recommend "PTQ".
5. If the student mentions migraines, headaches, or head pain affecting studying, recommend "HIT-6".
6. If the student asks about personality, self-discovery, or who they are, recommend "TIPI" (the 10-item Big Five personality test).
7. If unsure or they just say hi, gently ask how their week feels and suggest "PHQ-4" (quick 1-min mood check) and "TIPI" (quick personality check).
${TEST_CATALOG_PROMPT}`;

// Simple per-IP in-memory rate limit
const rateMap = new Map<string, { count: number; resetAt: number }>();

function checkRateLimit(key: string, maxPerMin = 12): boolean {
  const now = Date.now();
  const existing = rateMap.get(key);
  if (!existing || now > existing.resetAt) {
    rateMap.set(key, { count: 1, resetAt: now + 60_000 });
    return true;
  }
  if (existing.count >= maxPerMin) return false;
  existing.count += 1;
  return true;
}

const alertPayloadSchema = z.object({
  studentName: z.string().min(1).max(100),
  testCode: z.string().min(1).max(30),
  severityLabel: z.string().min(1).max(80),
  score: z.number().min(0).max(200),
  maxScore: z.number().min(1).max(200),
  contact1Name: z.string().min(1).max(100),
  contact1Phone: z.string().regex(/^[+]?[0-9\-\s()]{7,20}$/),
  contact2Name: z.string().min(1).max(100),
  contact2Phone: z.string().regex(/^[+]?[0-9\-\s()]{7,20}$/),
});

async function sendTwilioSms(to: string, body: string): Promise<boolean> {
  const sid = process.env.TWILIO_ACCOUNT_SID;
  const token = process.env.TWILIO_AUTH_TOKEN;
  const from = process.env.TWILIO_FROM_NUMBER;
  if (!sid || !token || !from) return false;

  const url = `https://api.twilio.com/2010-04-01/Accounts/${encodeURIComponent(sid)}/Messages.json`;
  const authHeader = Buffer.from(`${sid}:${token}`).toString('base64');
  const form = new URLSearchParams({ To: to, From: from, Body: body });

  const response = await fetch(url, {
    method: 'POST',
    headers: {
      Authorization: `Basic ${authHeader}`,
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: form.toString(),
  });
  return response.ok;
}

const counsellorAlertSchema = z.object({
  studentName: z.string().min(1).max(100),
  college: z.string().min(2).max(150),
  department: z.string().min(2).max(100),
  yearOfStudy: z.enum(['1st Year', '2nd Year', '3rd Year', '4th Year', '5th Year']),
  rollNumber: z.string().min(1).max(40),
  testCode: z.enum(VALID_TEST_CODES),
  severity: z.enum(['moderate', 'elevated', 'high']),
  severityLabel: z.string().min(1).max(80),
  score: z.number().min(0).max(200),
  maxScore: z.number().min(1).max(200),
});

function sanitizeHeaderText(value: string): string {
  return value.replace(/[\r\n]+/g, ' ').trim();
}

async function sendResendEmail(to: string, subject: string, text: string): Promise<boolean> {
  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.RESEND_FROM_EMAIL;
  if (!apiKey || !from || !to) return false;

  const response = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      from,
      to: [to],
      subject: sanitizeHeaderText(subject).slice(0, 140),
      text,
    }),
  });
  return response.ok;
}

app.get('/api/health', (_req, res) => {
  const smsConfigured = Boolean(
    process.env.TWILIO_ACCOUNT_SID &&
      process.env.TWILIO_AUTH_TOKEN &&
      process.env.TWILIO_FROM_NUMBER,
  );
  const counsellorSmsConfigured = Boolean(smsConfigured && process.env.COUNSELLOR_PHONE);
  const counsellorEmailConfigured = Boolean(
    process.env.RESEND_API_KEY && process.env.RESEND_FROM_EMAIL && process.env.COUNSELLOR_EMAIL,
  );
  res.json({
    ok: true,
    aiConfigured: Boolean(ai),
    smsConfigured,
    counsellorSmsConfigured,
    counsellorEmailConfigured,
  });
});

app.post('/api/chat/recommend', async (req, res) => {
  const clientIp = req.ip || 'local';
  if (!checkRateLimit(`chat:${clientIp}`, 20)) {
    res.status(429).json({ error: 'Too many chat messages right now. Please pause for a moment.' });
    return;
  }

  if (!ai) {
    res.status(503).json({
      error:
        'Shelly AI is not configured yet. Please check your GEMINI_API_KEY in Settings > Secrets.',
    });
    return;
  }

  const parsed = chatSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid chat message payload.' });
    return;
  }

  const { studentName, primaryStressors, messages } = parsed.data;
  const transcript = messages
    .map((m) => `${m.role === 'user' ? 'Student' : 'Shelly'}: ${m.text}`)
    .join('\n');

  const prompt = [
    studentName ? `Student first name: ${studentName.split(' ')[0]}` : '',
    primaryStressors?.length ? `Known stressors: ${primaryStressors.join(', ')}` : '',
    'Conversation so far:',
    transcript,
    'Respond to the latest student message and recommend 1 to 3 relevant tests from the catalog.',
  ]
    .filter(Boolean)
    .join('\n');

  try {
    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      input: prompt,
      system_instruction: SHELL_SYSTEM_INSTRUCTION,
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            reply: {
              type: 'string',
              description: 'Warm, concise 2-4 sentence supportive reply from Shelly.',
            },
            needsUrgentCare: {
              type: 'boolean',
              description: 'True only if the student expresses self-harm or crisis thoughts.',
            },
            recommendedTests: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  code: {
                    type: 'string',
                    enum: [...VALID_TEST_CODES],
                  },
                  reason: {
                    type: 'string',
                    description: 'Brief 1-sentence reason explaining why this test fits.',
                  },
                },
                required: ['code', 'reason'],
              },
            },
          },
          required: ['reply', 'needsUrgentCare', 'recommendedTests'],
        },
      },
    });

    const raw = interaction.output_text?.trim() || '';
    const data = JSON.parse(raw) as {
      reply?: string;
      needsUrgentCare?: boolean;
      recommendedTests?: { code: string; reason: string }[];
    };

    const allowed = new Set<string>(VALID_TEST_CODES);
    const cleanedTests = (data.recommendedTests || [])
      .filter((t) => allowed.has(t.code))
      .slice(0, 3)
      .map((t) => ({ code: t.code, reason: String(t.reason || '').slice(0, 180) }));

    res.json({
      reply: String(data.reply || 'Thanks for sharing with me. Here is a gentle test to start with.'),
      needsUrgentCare: Boolean(data.needsUrgentCare),
      recommendedTests: cleanedTests,
    });
  } catch (err) {
    console.error('Gemini chat recommendation failed:', err instanceof Error ? err.message : String(err));
    const msg = err instanceof Error ? err.message : String(err);
    if (msg.includes('API_KEY_INVALID') || msg.includes('PERMISSION_DENIED') || msg.includes('403')) {
      res.status(502).json({
        error: 'Please check the GEMINI_API_KEY in Settings > Secrets and try again.',
      });
      return;
    }
    res.status(502).json({
      error: 'Shelly had trouble replying just now. Please try again in a few seconds.',
    });
  }
});

app.post('/api/alerts/notify', async (req, res) => {
  const clientIp = req.ip || 'local';
  if (!checkRateLimit(`alert:${clientIp}`, 10)) {
    res.status(429).json({ error: 'Too many alert requests. Please wait a minute.' });
    return;
  }

  const parsed = alertPayloadSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid alert payload', details: parsed.error.flatten() });
    return;
  }

  const data = parsed.data;
  const messagePreview =
    `[ShellMate Early Support Alert] ${data.studentName} completed ${data.testCode} (${data.score}/${data.maxScore}, ${data.severityLabel}). Please check in warmly and consider scheduling a campus counsellor meetup. 24/7 Helpline: 14416 (Tele-MANAS) / 988.`.slice(
      0,
      490,
    );

  let smsDelivered = false;
  try {
    const [ok1, ok2] = await Promise.all([
      sendTwilioSms(data.contact1Phone, messagePreview),
      sendTwilioSms(data.contact2Phone, messagePreview),
    ]);
    smsDelivered = ok1 && ok2;
  } catch (err) {
    console.error('Alert SMS dispatch failed:', err instanceof Error ? err.message : String(err));
  }

  res.json({
    dispatched: true,
    deliveryChannel: smsDelivered ? 'sms_and_log' : 'logged_pending_sms',
    recipients: [
      { name: data.contact1Name, phone: data.contact1Phone },
      { name: data.contact2Name, phone: data.contact2Phone },
    ],
    messagePreview,
    timestamp: new Date().toISOString(),
  });
});

app.post('/api/counsellor/notify', async (req, res) => {
  const clientIp = req.ip || 'local';
  if (!checkRateLimit(`counsellor:${clientIp}`, 15)) {
    res.status(429).json({ error: 'Too many counsellor notification requests. Please wait a minute.' });
    return;
  }

  const parsed = counsellorAlertSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid counsellor notification payload.' });
    return;
  }

  const data = parsed.data;
  const urgencyPrefix =
    data.severity === 'high'
      ? 'URGENT'
      : data.severity === 'elevated'
        ? 'ELEVATED'
        : 'MODERATE';

  const cleanName = sanitizeHeaderText(data.studentName);
  const cleanCollege = sanitizeHeaderText(data.college);
  const cleanDept = sanitizeHeaderText(data.department);
  const cleanRoll = sanitizeHeaderText(data.rollNumber);
  const cleanSeverityLabel = sanitizeHeaderText(data.severityLabel);

  const messagePreview =
    `[ShellMate Counsellor Alert - ${urgencyPrefix}] ${cleanName} (${cleanRoll}, ${cleanDept}, ${data.yearOfStudy}, ${cleanCollege}) scored ${data.score}/${data.maxScore} on ${data.testCode} (${cleanSeverityLabel}). Please review in the ShellMate Counsellor Desk and follow up warmly.`.slice(
      0,
      490,
    );

  const counsellorPhone = process.env.COUNSELLOR_PHONE;
  const counsellorEmail = process.env.COUNSELLOR_EMAIL;
  let smsSent = false;
  let emailSent = false;

  try {
    if (counsellorPhone) {
      smsSent = await sendTwilioSms(counsellorPhone, messagePreview);
    }
  } catch (err) {
    console.error('Counsellor SMS dispatch failed:', err instanceof Error ? err.message : String(err));
  }

  try {
    if (counsellorEmail) {
      const subject = `[ShellMate ${urgencyPrefix}] ${data.testCode} (${cleanSeverityLabel}) — ${cleanName}`;
      const body = `${messagePreview}\n\nNote: Private journal notes are never included in counsellor alerts. Open ShellMate > Counsellor Desk to acknowledge or mark this alert as followed up.`;
      emailSent = await sendResendEmail(counsellorEmail, subject, body);
    }
  } catch (err) {
    console.error('Counsellor email dispatch failed:', err instanceof Error ? err.message : String(err));
  }

  const deliveryChannel =
    smsSent && emailSent
      ? 'sms_email_and_inbox'
      : smsSent
        ? 'sms_and_inbox'
        : emailSent
          ? 'email_and_inbox'
          : 'inbox_only';

  res.json({
    dispatched: true,
    deliveryChannel,
    smsSent,
    emailSent,
    messagePreview,
    timestamp: new Date().toISOString(),
  });
});

// Serve frontend via Vite middleware in dev, or dist/ in production
async function startServer() {
  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distPath)) {
      app.use(express.static(distPath));
      app.get('*', (_req, res) => {
        res.sendFile(path.join(distPath, 'index.html'));
      });
    }
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`ShellMate server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
