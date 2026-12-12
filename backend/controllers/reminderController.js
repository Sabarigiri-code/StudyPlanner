const mongoose = require('mongoose');
const Task = require('../models/Task');
const ReminderSettings = require('../models/ReminderSettings');
const ReminderLog = require('../models/ReminderLog');
const {
    getProviderStatus,
    addSseClient,
    getOrCreateSettings,
    buildAiCallScript,
    generateAiReply,
    sendOverdueEmail,
    triggerOverdueAiCall,
    sendOverdueMobilePush
} = require('../services/reminderService');

const escapeXml = (str = '') =>
    String(str)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&apos;');

// GET /api/reminders/stream (Real-time Server-Sent Events)
exports.streamEvents = (req, res) => {
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders?.();
    res.write(`event: connected\ndata: ${JSON.stringify({ ok: true, time: new Date().toISOString() })}\n\n`);
    addSseClient(res);
};

// GET /api/reminders/settings
exports.getSettings = async (req, res) => {
    try {
        const settings = await getOrCreateSettings();
        res.status(200).json({
            settings,
            providers: getProviderStatus(settings)
        });
    } catch (err) {
        res.status(500).json({ message: 'Error loading reminder settings', error: err.message });
    }
};

const normalizePhone = (raw = '', countryCode = '+91') => {
    const cleaned = String(raw).replace(/[\s()-]/g, '').trim();
    if (!cleaned) return '';
    if (cleaned.startsWith('+')) return cleaned;
    const digits = cleaned.replace(/\D/g, '').replace(/^0+/, '');
    if (!digits) return '';
    const prefix = typeof countryCode === 'string' && countryCode.startsWith('+') ? countryCode : '+91';
    if (digits.startsWith(prefix.slice(1)) && digits.length >= 11) return `+${digits}`;
    return `${prefix}${digits}`;
};

const normalizeTelegramUser = (raw = '') => {
    const trimmed = String(raw).trim();
    if (!trimmed) return '';
    if (trimmed.startsWith('@') || trimmed.startsWith('+')) return trimmed;
    const stripped = trimmed.replace(/^https?:\/\/t\.me\//i, '').replace(/\//g, '');
    if (!stripped) return '';
    if (/^\d{8,}$/.test(stripped)) return `+${stripped}`;
    return stripped.startsWith('@') ? stripped : `@${stripped}`;
};

const normalizeNtfyTopic = (raw = '') =>
    String(raw)
        .trim()
        .replace(/^https?:\/\/ntfy\.sh\//i, '')
        .replace(/^\/+|\/+$/g, '')
        .replace(/\s+/g, '-');

// PUT /api/reminders/settings
exports.updateSettings = async (req, res) => {
    try {
        const {
            userName, email, phone, countryCode, emailEnabled, callEnabled,
            callProvider, telegramUser, ntfyTopic,
            aiPersona, graceMinutes, defaultCheckInTime, markedDates, lastActivityDate
        } = req.body;
        const updates = { updatedAt: new Date() };
        if (userName !== undefined) updates.userName = String(userName).trim() || 'Sabari';
        if (email !== undefined) updates.email = String(email).trim();
        if (phone !== undefined) updates.phone = normalizePhone(phone, countryCode);
        if (emailEnabled !== undefined) updates.emailEnabled = Boolean(emailEnabled);
        if (callEnabled !== undefined) updates.callEnabled = Boolean(callEnabled);
        if (['auto', 'callmebot', 'twilio', 'browser'].includes(callProvider)) {
            updates.callProvider = callProvider;
        }
        if (telegramUser !== undefined) updates.telegramUser = normalizeTelegramUser(telegramUser);
        if (ntfyTopic !== undefined) updates.ntfyTopic = normalizeNtfyTopic(ntfyTopic);
        if (['Friendly Coach', 'Strict Mentor', 'Calm Study Buddy'].includes(aiPersona)) {
            updates.aiPersona = aiPersona;
        }
        if (graceMinutes !== undefined) {
            updates.graceMinutes = Math.max(0, Math.min(120, Number(graceMinutes) || 0));
        }
        if (defaultCheckInTime !== undefined && /^\d{2}:\d{2}$/.test(defaultCheckInTime)) {
            updates.defaultCheckInTime = defaultCheckInTime;
            // Clear future reminded marked dates if check-in time was adjusted
            const todayStr = new Date().toISOString().slice(0, 10);
            const existing = await ReminderSettings.findOne({ key: 'default' });
            if (existing?.remindedMarkedDates?.length) {
                updates.remindedMarkedDates = existing.remindedMarkedDates.filter((d) => d < todayStr);
            }
        }
        if (Array.isArray(markedDates)) {
            const cleanDates = Array.from(new Set(markedDates.filter((d) => /^\d{4}-\d{2}-\d{2}$/.test(d))));
            updates.markedDates = cleanDates;
        }
        if (lastActivityDate !== undefined && /^\d{4}-\d{2}-\d{2}$/.test(lastActivityDate)) {
            updates.lastActivityDate = lastActivityDate;
        }

        const settings = await ReminderSettings.findOneAndUpdate(
            { key: 'default' },
            updates,
            { new: true, upsert: true }
        );

        res.status(200).json({
            settings,
            providers: getProviderStatus(settings)
        });
    } catch (err) {
        res.status(500).json({ message: 'Error saving reminder settings', error: err.message });
    }
};

// GET /api/reminders/logs
exports.getLogs = async (req, res) => {
    try {
        const logs = await ReminderLog.find().sort({ triggeredAt: -1 }).limit(30);
        res.status(200).json(logs);
    } catch (err) {
        res.status(500).json({ message: 'Error loading reminder logs', error: err.message });
    }
};

// DELETE /api/reminders/logs
exports.clearLogs = async (req, res) => {
    try {
        await ReminderLog.deleteMany({});
        res.status(200).json({ message: 'Logs cleared' });
    } catch (err) {
        res.status(500).json({ message: 'Error clearing logs', error: err.message });
    }
};

// POST /api/reminders/test
exports.triggerTestReminder = async (req, res) => {
    try {
        const { channel = 'both', taskId, taskTitle, subject, priority, date, dueTime } = req.body;
        const settings = await getOrCreateSettings();

        let task = null;
        if (taskId && mongoose.Types.ObjectId.isValid(taskId)) {
            task = await Task.findById(taskId);
        }
        if (!task) {
            task = {
                _id: null,
                title: taskTitle || 'Physics Midterm Ch. 1–4 Revision',
                subject: subject || 'Physics',
                priority: priority || 'High',
                date: date || new Date().toISOString().slice(0, 10),
                dueTime: dueTime || new Date().toTimeString().slice(0, 5)
            };
        }

        const results = {};
        if (channel === 'email' || channel === 'both') {
            results.emailLog = await sendOverdueEmail({ task, settings });
        }
        if (channel === 'call' || channel === 'both') {
            results.callLog = await triggerOverdueAiCall({ task, settings });
        }
        if (channel === 'push' || (channel === 'both' && (settings.ntfyTopic || process.env.NTFY_TOPIC))) {
            results.pushLog = await sendOverdueMobilePush({ task, settings });
        }

        res.status(200).json(results);
    } catch (err) {
        res.status(500).json({ message: 'Error triggering reminder', error: err.message });
    }
};

// POST /api/reminders/ai-reply (Used by in-browser AI Voice Call AND Twilio callback)
exports.handleAiCallReply = async (req, res) => {
    try {
        const { taskId, taskTitle, subject, userReply, logId } = req.body;
        const settings = await getOrCreateSettings();

        let task = null;
        if (taskId && mongoose.Types.ObjectId.isValid(taskId)) {
            task = await Task.findById(taskId);
        }
        const taskContext = task || {
            title: taskTitle || 'your study task',
            subject: subject || 'General'
        };

        const { replyText, action } = await generateAiReply({
            task: taskContext,
            userReply,
            persona: settings.aiPersona
        });

        // Apply task action in MongoDB if task exists
        let updatedTask = null;
        if (task) {
            if (action === 'complete') {
                task.completed = true;
                task.status = 'done';
                updatedTask = await task.save();
            } else if (action.startsWith('snooze_')) {
                const mins = Number(action.split('_')[1]) || 15;
                const nextDue = new Date(Date.now() + mins * 60000);
                task.dueAt = nextDue;
                task.date = nextDue.toISOString().slice(0, 10);
                task.dueTime = nextDue.toTimeString().slice(0, 5);
                task.emailRemindedAt = null;
                task.callRemindedAt = null;
                updatedTask = await task.save();
            } else if (action === 'start_focus') {
                task.status = 'motion';
                updatedTask = await task.save();
            }
        }

        if (logId && mongoose.Types.ObjectId.isValid(logId)) {
            await ReminderLog.findByIdAndUpdate(logId, {
                userReply: String(userReply || ''),
                aiFollowUp: replyText
            });
        }

        res.status(200).json({ replyText, action, updatedTask });
    } catch (err) {
        res.status(500).json({ message: 'Error handling AI reply', error: err.message });
    }
};

// POST/GET /api/reminders/twiml/:taskId (Twilio Programmable Voice Webhook)
exports.serveTwiml = async (req, res) => {
    try {
        const settings = await getOrCreateSettings();
        let task = null;
        if (mongoose.Types.ObjectId.isValid(req.params.taskId)) {
            task = await Task.findById(req.params.taskId);
        }
        const script = buildAiCallScript({
            task: task || { title: 'your overdue task', subject: 'General', date: new Date().toISOString().slice(0, 10) },
            userName: settings.userName,
            persona: settings.aiPersona
        });

        const base = (process.env.PUBLIC_BASE_URL || '').replace(/\/$/, '');
        const actionAttr = base ? ` action="${escapeXml(base)}/api/reminders/twiml/${req.params.taskId}/respond" method="POST"` : '';

        const xml = `<?xml version="1.0" encoding="UTF-8"?>
<Response>
  <Gather input="speech" timeout="5" speechTimeout="auto"${actionAttr}>
    <Say>${escapeXml(script)}</Say>
  </Gather>
  <Say>I did not catch a response. Please open StudyFlow to complete your task. Goodbye!</Say>
</Response>`;

        res.type('text/xml').send(xml);
    } catch {
        res.type('text/xml').send('<Response><Say>StudyFlow reminder: please complete your overdue task.</Say></Response>');
    }
};

// POST /api/reminders/twiml/:taskId/respond (Twilio Speech Gather Webhook)
exports.handleTwimlRespond = async (req, res) => {
    try {
        const speechResult = req.body.SpeechResult || '';
        const settings = await getOrCreateSettings();
        const task = mongoose.Types.ObjectId.isValid(req.params.taskId)
            ? await Task.findById(req.params.taskId)
            : null;

        const { replyText, action } = await generateAiReply({
            task: task || { title: 'your study task', subject: 'General' },
            userReply: speechResult,
            persona: settings.aiPersona
        });

        if (task) {
            if (action === 'complete') {
                task.completed = true;
                task.status = 'done';
                await task.save();
            } else if (action.startsWith('snooze_')) {
                const mins = Number(action.split('_')[1]) || 15;
                const nextDue = new Date(Date.now() + mins * 60000);
                task.dueAt = nextDue;
                task.emailRemindedAt = null;
                task.callRemindedAt = null;
                await task.save();
            } else if (action === 'start_focus') {
                task.status = 'motion';
                await task.save();
            }
        }

        const xml = `<?xml version="1.0" encoding="UTF-8"?>
<Response>
  <Say>${escapeXml(replyText)}</Say>
</Response>`;
        res.type('text/xml').send(xml);
    } catch {
        res.type('text/xml').send('<Response><Say>Thanks! Open StudyFlow to finish your study task.</Say></Response>');
    }
};
