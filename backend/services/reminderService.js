const mongoose = require('mongoose');
const nodemailer = require('nodemailer');
const Task = require('../models/Task');
const ReminderSettings = require('../models/ReminderSettings');
const ReminderLog = require('../models/ReminderLog');

const sseClients = new Set();

const escapeXml = (str = '') =>
    String(str)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&apos;');

const getProviderStatus = (settings = null) => {
    const smtpConfigured = Boolean(
        (process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS) ||
        (process.env.GMAIL_USER && process.env.GMAIL_APP_PASSWORD)
    );
    const twilioConfigured = Boolean(
        process.env.TWILIO_ACCOUNT_SID &&
        process.env.TWILIO_AUTH_TOKEN &&
        process.env.TWILIO_PHONE_NUMBER
    );
    const callmebotConfigured = Boolean((settings?.telegramUser || process.env.CALLMEBOT_USER || '').trim());
    const ntfyConfigured = Boolean((settings?.ntfyTopic || process.env.NTFY_TOPIC || '').trim());
    const aiConfigured = Boolean(process.env.GEMINI_API_KEY || process.env.OPENAI_API_KEY);
    const rawPublicUrl = (process.env.PUBLIC_BASE_URL || '').trim();
    const publicUrlConfigured = Boolean(
        rawPublicUrl &&
        /^https?:\/\//i.test(rawPublicUrl) &&
        !rawPublicUrl.includes('your-public-domain') &&
        !rawPublicUrl.includes('your-ngrok-or-domain') &&
        !rawPublicUrl.includes('localhost') &&
        !rawPublicUrl.includes('127.0.0.1')
    );
    const rawTwimlBinUrl = (process.env.TWILIO_TWIML_BIN_URL || '').trim();
    const twimlBinConfigured = Boolean(
        rawTwimlBinUrl &&
        /^https:\/\/handler\.twilio\.com\/twiml\//i.test(rawTwimlBinUrl)
    );

    return {
        smtpConfigured,
        twilioConfigured,
        callmebotConfigured,
        ntfyConfigured,
        aiConfigured,
        publicUrlConfigured,
        twimlBinConfigured
    };
};

const addSseClient = (res) => {
    sseClients.add(res);
    res.on('close', () => {
        sseClients.delete(res);
    });
};

const broadcastEvent = (eventName, payload) => {
    const data = `event: ${eventName}\ndata: ${JSON.stringify(payload)}\n\n`;
    for (const client of sseClients) {
        try {
            client.write(data);
        } catch {
            sseClients.delete(client);
        }
    }
};

const DEFAULT_REMINDER_SETTINGS = {
    userName: 'Sabari',
    email: '',
    phone: '',
    emailEnabled: true,
    callEnabled: true,
    callProvider: 'auto',
    telegramUser: '',
    ntfyTopic: '',
    aiPersona: 'Friendly Coach',
    graceMinutes: 0,
    defaultCheckInTime: '20:00',
    markedDates: [],
    remindedMarkedDates: [],
    lastActivityDate: ''
};

const persistReminderLog = async (payload) => {
    if (mongoose.connection.readyState === 1) {
        return ReminderLog.create(payload);
    }
    return { _id: `local-${Date.now()}`, ...payload, triggeredAt: new Date() };
};

const toAsciiCallText = (text = '', maxLen = 0) => {
    const clean = String(text).replace(/[^\x20-\x7E]/g, ' ').replace(/\s+/g, ' ').trim();
    if (!maxLen || clean.length <= maxLen) return clean;
    const sliced = clean.slice(0, maxLen - 3);
    const lastSpace = sliced.lastIndexOf(' ');
    return `${(lastSpace > 40 ? sliced.slice(0, lastSpace) : sliced).trim()}...`;
};

const getOrCreateSettings = async () => {
    if (mongoose.connection.readyState !== 1) {
        return { ...DEFAULT_REMINDER_SETTINGS };
    }
    let doc = await ReminderSettings.findOne({ key: 'default' });
    if (!doc) {
        doc = await ReminderSettings.create({ key: 'default' });
    }
    return doc;
};

const buildAiCallScript = ({ task, userName = 'Sabari', persona = 'Friendly Coach' }) => {
    const dueLabel = task.dueTime ? `which was due at ${task.dueTime}` : `scheduled for ${task.date}`;
    const subjectLabel = task.subject || 'your study plan';
    const cleanTitle = String(task.title || 'your study task').replace(/["']/g, '');

    if (persona === 'Strict Mentor') {
        return `Hello ${userName}. This is your StudyFlow Accountability Agent calling. Your ${task.priority || 'Medium'} priority task ${cleanTitle} in ${subjectLabel}, ${dueLabel}, is still incomplete. Stop putting it off, open StudyFlow right now and commit to a 25 minute focus sprint.`;
    }
    if (persona === 'Calm Study Buddy') {
        return `Hey ${userName}, it is your StudyFlow study buddy checking in gently. I noticed ${cleanTitle} for ${subjectLabel}, ${dueLabel}, has not been checked off yet. Even 15 focused minutes right now will move it forward.`;
    }
    return `Hi ${userName}! This is your StudyFlow AI Coach calling with a real time reminder. You have not completed ${cleanTitle} for ${subjectLabel}, ${dueLabel}. Open StudyFlow now to start a quick focus sprint or snooze it.`;
};

const buildEmailContent = ({ task, userName = 'Sabari' }) => {
    const subjectLine = `⏰ Overdue Study Reminder: "${task.title}" (${task.subject || 'General'})`;
    const dueInfo = task.dueTime ? `${task.date} at ${task.dueTime}` : task.date;
    const text = [
        `Hi ${userName},`,
        '',
        `Your task "${task.title}" (${task.subject || 'General'} • ${task.priority || 'Medium'} Priority) missed its scheduled deadline (${dueInfo}) and is still incomplete.`,
        '',
        'Open StudyFlow to start a focus sprint, reschedule it, or check it off.',
        '',
        '— StudyFlow AI Reminder Engine'
    ].join('\n');

    const html = `
      <div style="font-family:Inter,Arial,sans-serif;max-width:560px;margin:0 auto;padding:24px;background:#F8FAFC;border-radius:16px;border:1px solid #E2E8F0;">
        <div style="background:linear-gradient(135deg,#4F46E5,#7C3AED);padding:20px 24px;border-radius:12px;color:#FFFFFF;">
          <p style="margin:0;font-size:11px;font-weight:700;letter-spacing:0.15em;text-transform:uppercase;opacity:0.9;">StudyFlow Real-Time Reminder</p>
          <h2 style="margin:6px 0 0;font-size:20px;">Task Deadline Missed</h2>
        </div>
        <div style="padding:20px 4px;color:#0F172A;">
          <p style="margin:0 0 12px;font-size:15px;">Hi <strong>${escapeXml(userName)}</strong>,</p>
          <p style="margin:0 0 16px;font-size:14px;color:#334155;line-height:1.6;">
            You have not completed your scheduled task before its deadline:
          </p>
          <div style="background:#FFFFFF;border:1px solid #CBD5E1;border-left:4px solid #EF4444;border-radius:10px;padding:14px 16px;margin-bottom:18px;">
            <p style="margin:0 0 4px;font-size:15px;font-weight:700;color:#0F172A;">${escapeXml(task.title)}</p>
            <p style="margin:0;font-size:12px;color:#64748B;">Subject: ${escapeXml(task.subject || 'General')} • Priority: ${escapeXml(task.priority || 'Medium')} • Due: ${escapeXml(dueInfo)}</p>
          </div>
          <p style="margin:0;font-size:13px;color:#475569;">Jump back into StudyFlow now to finish a quick 25-minute focus sprint and keep your streak alive.</p>
        </div>
      </div>
    `;
    return { subjectLine, text, html };
};

const generateAiReply = async ({ task, userReply = '', persona = 'Friendly Coach' }) => {
    const cleanReply = String(userReply || '').trim();
    const lower = cleanReply.toLowerCase();

    // Optional live Gemini LLM response if GEMINI_API_KEY is configured
    if (process.env.GEMINI_API_KEY && cleanReply) {
        try {
            const prompt = `You are a ${persona} AI voice assistant calling a student named about an overdue task "${task.title}" (${task.subject}). The student just said: "${cleanReply}". Reply in 2 concise, natural spoken sentences (under 40 words total) encouraging them to finish or confirming snooze/completion.`;
            const res = await fetch(
                `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${process.env.GEMINI_API_KEY}`,
                {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }] })
                }
            );
            if (res.ok) {
                const json = await res.json();
                const text = json?.candidates?.[0]?.content?.parts?.[0]?.text?.trim();
                if (text) {
                    let action = 'acknowledge';
                    if (/done|finish|complet/i.test(lower)) action = 'complete';
                    else if (/snooze|later|15|30|delay|minute/i.test(lower)) action = 'snooze_15';
                    else if (/start|focus|now|yes|okay|sprint/i.test(lower)) action = 'start_focus';
                    return { replyText: text, action };
                }
            }
        } catch {
            // Fall through to built-in coach logic
        }
    }

    if (/done|finish|complet|checked/i.test(lower)) {
        return {
            replyText: `Awesome job! I've marked "${task.title}" as completed and credited your XP. Keep that momentum going!`,
            action: 'complete'
        };
    }
    if (/snooze|later|15|30|busy|delay|minute/i.test(lower)) {
        const mins = /30/.test(lower) ? 30 : 15;
        return {
            replyText: `Got it—I've snoozed "${task.title}" by ${mins} minutes. Settle in and knock it out as soon as you're free!`,
            action: `snooze_${mins}`
        };
    }
    if (/start|focus|now|yes|okay|sure|sprint|doing/i.test(lower)) {
        return {
            replyText: `Love that energy! Starting a deep focus sprint for "${task.title}" now. Put your phone down and finish strong!`,
            action: 'start_focus'
        };
    }
    return {
        replyText: `I hear you. Let's tackle "${task.title}" in one small 15-minute block right now—you'll feel much better once it's done!`,
        action: 'acknowledge'
    };
};

const sendOverdueEmail = async ({ task, settings }) => {
    const { smtpConfigured } = getProviderStatus();
    const recipient = (settings?.email || '').trim();
    const { subjectLine, text, html } = buildEmailContent({ task, userName: settings?.userName || 'Sabari' });

    let status = 'simulated';
    let provider = 'Local Preview (Configure SMTP_* in backend/.env)';

    if (smtpConfigured && recipient) {
        try {
            const transporter = process.env.GMAIL_USER
                ? nodemailer.createTransport({
                      service: 'gmail',
                      auth: { user: process.env.GMAIL_USER, pass: process.env.GMAIL_APP_PASSWORD }
                  })
                : nodemailer.createTransport({
                      host: process.env.SMTP_HOST,
                      port: Number(process.env.SMTP_PORT || 587),
                      secure: process.env.SMTP_SECURE === 'true',
                      auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS }
                  });

            await transporter.sendMail({
                from: process.env.SMTP_FROM || process.env.SMTP_USER || process.env.GMAIL_USER,
                to: recipient,
                subject: subjectLine,
                text,
                html
            });
            status = 'sent';
            provider = 'SMTP (Nodemailer)';
        } catch (err) {
            status = 'failed';
            provider = `SMTP Error: ${err.message}`;
        }
    }

    const logPayload = {
        taskId: mongoose.Types.ObjectId.isValid(task._id) ? task._id : null,
        taskTitle: task.title,
        subject: task.subject || 'General',
        channel: 'email',
        recipient: recipient || 'No email set',
        status,
        provider,
        message: `${subjectLine}\n\n${text}`
    };
    const log = await persistReminderLog(logPayload);

    broadcastEvent('reminder_email', {
        log,
        task: { id: String(task._id || task.id || ''), title: task.title, subject: task.subject },
        emailSubject: subjectLine,
        emailText: text
    });

    return log;
};

const normalizePhone = (raw = '') => {
    const cleaned = String(raw).replace(/[\s()-]/g, '').trim();
    if (!cleaned) return '';
    if (cleaned.startsWith('+')) return cleaned;
    if (/^[6-9]\d{9}$/.test(cleaned)) return `+91${cleaned}`;
    if (/^0[6-9]\d{9}$/.test(cleaned)) return `+91${cleaned.slice(1)}`;
    if (/^91[6-9]\d{9}$/.test(cleaned)) return `+${cleaned}`;
    return cleaned;
};

const placeCallMeBotCall = async ({ targetUser, asciiScript }) => {
    const text = toAsciiCallText(asciiScript, 250);
    const url = `https://api.callmebot.com/start.php?user=${encodeURIComponent(targetUser)}&text=${encodeURIComponent(text)}&lang=en-US-Standard-C&rpt=2&cc=yes`;
    try {
        const res = await fetch(url, { method: 'GET' });
        const body = await res.text();
        const plain = body
            .replace(/<head[\s\S]*?<\/head>/gi, ' ')
            .replace(/<script[\s\S]*?<\/script>/gi, ' ')
            .replace(/<style[\s\S]*?<\/style>/gi, ' ')
            .replace(/<[^>]*>/g, ' ')
            .replace(/\s+/g, ' ')
            .trim();
        const lower = plain.toLowerCase();
        if (!res.ok || /\b(error|warning|not authorized|cannot call|failed|invalid|limit)\b/i.test(lower)) {
            const errIdx = plain.search(/\b(error|warning)\b/i);
            const snippet = errIdx >= 0 ? plain.slice(errIdx, errIdx + 220) : plain.slice(0, 220);
            const detail = lower.includes('not authorized')
                ? `${targetUser} is not authorized yet. Authorize at https://api2.callmebot.com/txt/auth.php or send /start to @CallMeBot_API in Telegram.`
                : (snippet || `HTTP ${res.status}`);
            return {
                status: 'failed',
                provider: `CallMeBot Error: ${detail}`
            };
        }
        return { status: 'sent', provider: 'CallMeBot Free Telegram Voice Call' };
    } catch (err) {
        return { status: 'failed', provider: `CallMeBot Error: ${err.message}` };
    }
};

const placeTwilioCall = async ({ recipient, asciiScript, taskId, publicUrlConfigured, twimlBinConfigured }) => {
    try {
        const sid = process.env.TWILIO_ACCOUNT_SID;
        const token = process.env.TWILIO_AUTH_TOKEN;
        const fromNumber = process.env.TWILIO_PHONE_NUMBER;
        const authHeader = 'Basic ' + Buffer.from(`${sid}:${token}`).toString('base64');

        // Trial accounts restrict optional parameters like Twiml and Method; send only To, From, and Url.
        const params = new URLSearchParams();
        params.append('To', recipient);
        params.append('From', fromNumber);

        if (publicUrlConfigured && taskId) {
            const base = process.env.PUBLIC_BASE_URL.replace(/\/$/, '');
            params.append('Url', `${base}/api/reminders/twiml/${taskId}`);
        } else if (twimlBinConfigured) {
            const binBase = process.env.TWILIO_TWIML_BIN_URL.trim();
            const sep = binBase.includes('?') ? '&' : '?';
            params.append('Url', `${binBase}${sep}msg=${encodeURIComponent(asciiScript)}`);
        } else {
            const inlineTwiml = `<Response><Say>${escapeXml(asciiScript)}</Say></Response>`;
            params.append('Url', `https://twimlets.com/echo?Twiml=${encodeURIComponent(inlineTwiml)}`);
        }

        const res = await fetch(`https://api.twilio.com/2010-04-01/Accounts/${sid}/Calls.json`, {
            method: 'POST',
            headers: {
                Authorization: authHeader,
                'Content-Type': 'application/x-www-form-urlencoded'
            },
            body: params.toString()
        });
        const data = await res.json();
        if (res.ok) {
            return { status: 'sent', provider: `Twilio Programmable Voice (${data.sid})` };
        }
        const codePart = data.code ? ` [${data.code}]` : '';
        return { status: 'failed', provider: `Twilio Error${codePart}: ${data.message || res.status}` };
    } catch (err) {
        return { status: 'failed', provider: `Twilio Error: ${err.message}` };
    }
};

const triggerOverdueAiCall = async ({ task, settings }) => {
    const { twilioConfigured, publicUrlConfigured, twimlBinConfigured } = getProviderStatus(settings);
    const recipient = normalizePhone(settings?.phone || '');
    const callmebotTarget = (settings?.telegramUser || process.env.CALLMEBOT_USER || '').trim();
    const mode = settings?.callProvider || 'auto';
    const persona = settings?.aiPersona || 'Friendly Coach';
    const script = buildAiCallScript({ task, userName: settings?.userName || 'Sabari', persona });
    const asciiScript = toAsciiCallText(script);

    let status = 'simulated';
    let provider = 'In-Browser AI Voice Call (Free Web Speech Agent)';
    let logRecipient = callmebotTarget || recipient || 'Browser Voice Agent';

    if (mode === 'browser') {
        logRecipient = 'Browser Voice Agent';
    } else if (mode === 'callmebot' || (mode === 'auto' && callmebotTarget)) {
        if (callmebotTarget) {
            logRecipient = callmebotTarget;
            ({ status, provider } = await placeCallMeBotCall({ targetUser: callmebotTarget, asciiScript }));
        } else {
            status = 'failed';
            provider = 'CallMeBot: Add your Telegram @username in Reminders settings (send /start to @CallMeBot_txtbot)';
        }
    } else if (mode === 'twilio' || (mode === 'auto' && twilioConfigured && recipient)) {
        if (twilioConfigured && recipient) {
            logRecipient = recipient;
            ({ status, provider } = await placeTwilioCall({
                recipient,
                asciiScript,
                taskId: task._id,
                publicUrlConfigured,
                twimlBinConfigured
            }));
        } else {
            status = 'failed';
            provider = 'Twilio: Add TWILIO_* credentials and recipient phone number';
        }
    }

    const log = await persistReminderLog({
        taskId: mongoose.Types.ObjectId.isValid(task._id) ? task._id : null,
        taskTitle: task.title,
        subject: task.subject || 'General',
        channel: 'ai_call',
        recipient: logRecipient,
        status,
        provider,
        message: script
    });

    if (status === 'sent') {
        broadcastEvent('reminder_call_placed', {
            log,
            task: {
                id: String(task._id || task.id || ''),
                title: task.title,
                subject: task.subject || 'General'
            },
            phone: logRecipient
        });
    } else {
        broadcastEvent('incoming_ai_call', {
            log,
            task: {
                id: String(task._id || task.id || ''),
                title: task.title,
                subject: task.subject || 'General',
                priority: task.priority || 'Medium',
                date: task.date,
                dueTime: task.dueTime || ''
            },
            persona,
            script,
            phone: logRecipient
        });
    }

    return log;
};

const sendOverdueMobilePush = async ({ task, settings }) => {
    const topic = (settings?.ntfyTopic || process.env.NTFY_TOPIC || '').trim();
    const message = buildAiCallScript({
        task,
        userName: settings?.userName || 'Sabari',
        persona: settings?.aiPersona || 'Friendly Coach'
    });

    let status = 'failed';
    let provider = 'ntfy.sh: Set a mobile alarm topic in Reminders settings';

    if (topic) {
        try {
            const res = await fetch(`https://ntfy.sh/${encodeURIComponent(topic)}`, {
                method: 'POST',
                headers: {
                    Title: toAsciiCallText(`Overdue Study Task: ${task.title}`, 100),
                    Priority: 'urgent',
                    Tags: 'alarm_clock,warning'
                },
                body: toAsciiCallText(message)
            });
            if (res.ok) {
                status = 'sent';
                provider = `ntfy.sh Urgent Push (${topic})`;
            } else {
                provider = `ntfy.sh Error (${res.status})`;
            }
        } catch (err) {
            provider = `ntfy.sh Error: ${err.message}`;
        }
    }

    const log = await persistReminderLog({
        taskId: mongoose.Types.ObjectId.isValid(task._id) ? task._id : null,
        taskTitle: task.title,
        subject: task.subject || 'General',
        channel: 'push',
        recipient: topic ? `ntfy.sh/${topic}` : 'No ntfy topic',
        status,
        provider,
        message
    });

    broadcastEvent('reminder_push', {
        log,
        task: { id: String(task._id || task.id || ''), title: task.title, subject: task.subject }
    });

    return log;
};

let isCheckingOverdue = false;

const processOverdueTasks = async () => {
    if (isCheckingOverdue || mongoose.connection.readyState !== 1) return;
    isCheckingOverdue = true;
    try {
        const settings = await getOrCreateSettings();
        if (!settings.emailEnabled && !settings.callEnabled) return;

        const cutoff = new Date(Date.now() - (settings.graceMinutes || 0) * 60000);
        const checkTime = /^\d{2}:\d{2}$/.test(settings.defaultCheckInTime || '')
            ? settings.defaultCheckInTime
            : '20:00';

        // Backfill dueAt for any legacy date-only tasks saved without a dueAt timestamp
        const legacyDateTasks = await Task.find({
            completed: false,
            reminderEnabled: true,
            dueAt: null,
            date: { $regex: /^\d{4}-\d{2}-\d{2}$/ }
        }).limit(10);
        for (const lt of legacyDateTasks) {
            const tStr = lt.dueTime && /^\d{2}:\d{2}$/.test(lt.dueTime) ? lt.dueTime : checkTime;
            const parsed = new Date(`${lt.date}T${tStr}:00`);
            if (!Number.isNaN(parsed.getTime())) {
                lt.dueAt = parsed;
                await lt.save();
            }
        }

        const candidates = await Task.find({
            completed: false,
            reminderEnabled: true,
            dueAt: { $ne: null, $lte: cutoff },
            $or: [
                ...(settings.emailEnabled ? [{ emailRemindedAt: null }] : []),
                ...(settings.callEnabled ? [{ callRemindedAt: null }] : [])
            ]
        }).limit(5);

        const hasNtfy = Boolean((settings.ntfyTopic || process.env.NTFY_TOPIC || '').trim());

        for (const task of candidates) {
            let triggeredTaskReminder = false;
            if (settings.emailEnabled && !task.emailRemindedAt) {
                task.emailRemindedAt = new Date();
                await task.save();
                await sendOverdueEmail({ task, settings });
                triggeredTaskReminder = true;
            }
            if (settings.callEnabled && !task.callRemindedAt) {
                task.callRemindedAt = new Date();
                await task.save();
                await triggerOverdueAiCall({ task, settings });
                triggeredTaskReminder = true;
            }
            if (hasNtfy && triggeredTaskReminder) {
                await sendOverdueMobilePush({ task, settings });
            }
        }

        // Check marked study dates on the Smart Calendar
        const markedDates = Array.isArray(settings.markedDates) ? settings.markedDates : [];
        const remindedSet = new Set(Array.isArray(settings.remindedMarkedDates) ? settings.remindedMarkedDates : []);
        for (const dateStr of markedDates) {
            if (remindedSet.has(dateStr)) continue;
            const targetDue = new Date(`${dateStr}T${checkTime}:00`);
            if (Number.isNaN(targetDue.getTime()) || targetDue > cutoff) continue;

            // Only trigger if no task was completed on that date and no study activity was logged
            const completedAny = await Task.exists({ date: dateStr, completed: true });
            const studiedOnDate = settings.lastActivityDate === dateStr || Boolean(completedAny);

            remindedSet.add(dateStr);
            settings.remindedMarkedDates = Array.from(remindedSet);
            await settings.save();

            if (!studiedOnDate) {
                const syntheticTask = {
                    _id: null,
                    title: `Marked Study Goal (${dateStr})`,
                    subject: 'Daily Study Plan',
                    priority: 'High',
                    date: dateStr,
                    dueTime: checkTime
                };
                if (settings.emailEnabled) {
                    await sendOverdueEmail({ task: syntheticTask, settings });
                }
                if (settings.callEnabled) {
                    await triggerOverdueAiCall({ task: syntheticTask, settings });
                }
                if (hasNtfy) {
                    await sendOverdueMobilePush({ task: syntheticTask, settings });
                }
            }
        }
    } catch (err) {
        console.error('Overdue reminder monitor error:', err.message);
    } finally {
        isCheckingOverdue = false;
    }
};

const startReminderMonitor = () => {
    setInterval(processOverdueTasks, 10000);
    setInterval(() => {
        for (const client of sseClients) {
            try {
                client.write(': keepalive\n\n');
            } catch {
                sseClients.delete(client);
            }
        }
    }, 25000);
};

module.exports = {
    getProviderStatus,
    addSseClient,
    broadcastEvent,
    getOrCreateSettings,
    buildAiCallScript,
    generateAiReply,
    sendOverdueEmail,
    triggerOverdueAiCall,
    sendOverdueMobilePush,
    processOverdueTasks,
    startReminderMonitor
};
