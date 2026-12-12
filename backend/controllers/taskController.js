const mongoose = require('mongoose');
const Task = require('../models/Task');
const ReminderSettings = require('../models/ReminderSettings');

const inferTaskType = (title = '') => {
    const lower = title.toLowerCase();
    if (lower.includes('exam') || lower.includes('midterm') || lower.includes('quiz')) return 'Exam';
    if (lower.includes('assign') || lower.includes('lab') || lower.includes('project')) return 'Assignment';
    return 'Revision';
};

const getDefaultCheckInTime = async () => {
    try {
        if (mongoose.connection.readyState !== 1) return '20:00';
        const doc = await ReminderSettings.findOne({ key: 'default' }).select('defaultCheckInTime');
        return doc?.defaultCheckInTime && /^\d{2}:\d{2}$/.test(doc.defaultCheckInTime)
            ? doc.defaultCheckInTime
            : '20:00';
    } catch {
        return '20:00';
    }
};

const computeDueAt = (date, dueTime, explicitDueAt, fallbackTime = '20:00') => {
    if (explicitDueAt) {
        const parsed = new Date(explicitDueAt);
        if (!Number.isNaN(parsed.getTime())) return parsed;
    }
    if (date && /^\d{4}-\d{2}-\d{2}$/.test(date)) {
        const timeToUse = dueTime && /^\d{2}:\d{2}$/.test(dueTime) ? dueTime : fallbackTime;
        const parsed = new Date(`${date}T${timeToUse}:00`);
        if (!Number.isNaN(parsed.getTime())) return parsed;
    }
    return null;
};

// Fetch all tasks
exports.getAllTasks = async (req, res) => {
    try {
        const tasks = await Task.find().sort({ createdAt: -1 });
        res.status(200).json(tasks);
    } catch (err) {
        res.status(500).json({ message: 'Error fetching tasks', error: err.message });
    }
};

// Create new task
exports.createTask = async (req, res) => {
    try {
        const {
            title, subject, date, dueTime, dueAt,
            reminderEnabled, priority, status, type, completed, notes
        } = req.body;
        if (!title || !title.trim()) {
            return res.status(400).json({ message: 'Task title is required' });
        }
        const isDone = Boolean(completed);
        const taskDate = date || new Date().toISOString().slice(0, 10);
        const taskDueTime = dueTime || '';
        const defaultTime = await getDefaultCheckInTime();
        const computedDueAt = computeDueAt(taskDate, taskDueTime, dueAt, defaultTime);

        const newTask = new Task({
            title: title.trim(),
            subject: (subject && subject.trim()) || 'General',
            date: taskDate,
            dueTime: taskDueTime,
            dueAt: computedDueAt,
            reminderEnabled: reminderEnabled !== undefined ? Boolean(reminderEnabled) : true,
            priority: ['High', 'Medium', 'Low'].includes(priority) ? priority : 'Medium',
            status: isDone ? 'done' : (['queued', 'motion', 'done'].includes(status) ? status : 'queued'),
            type: type || inferTaskType(title),
            notes: notes || '',
            completed: isDone
        });
        const savedTask = await newTask.save();
        res.status(201).json(savedTask);
    } catch (err) {
        res.status(500).json({ message: 'Error creating task', error: err.message });
    }
};

// Update task
exports.updateTask = async (req, res) => {
    try {
        if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
            return res.status(404).json({ message: 'Task not found' });
        }
        const existing = await Task.findById(req.params.id);
        if (!existing) {
            return res.status(404).json({ message: 'Task not found' });
        }

        const allowedFields = [
            'title', 'subject', 'date', 'dueTime', 'dueAt',
            'reminderEnabled', 'priority', 'status', 'type', 'completed', 'notes'
        ];
        const updates = {};
        for (const field of allowedFields) {
            if (req.body[field] !== undefined) {
                updates[field] = req.body[field];
            }
        }

        // Recompute dueAt when date, dueTime, or dueAt changes
        if (req.body.date !== undefined || req.body.dueTime !== undefined || req.body.dueAt !== undefined) {
            const nextDate = updates.date !== undefined ? updates.date : existing.date;
            const nextTime = updates.dueTime !== undefined ? updates.dueTime : existing.dueTime;
            const defaultTime = await getDefaultCheckInTime();
            const nextDueAt = computeDueAt(nextDate, nextTime, req.body.dueAt, defaultTime);
            updates.dueAt = nextDueAt;
            // Reset reminder flags when deadline is rescheduled
            if (nextDueAt && nextDueAt.getTime() > Date.now()) {
                updates.emailRemindedAt = null;
                updates.callRemindedAt = null;
            }
        }

        const updatedTask = await Task.findByIdAndUpdate(
            req.params.id,
            updates,
            { new: true, runValidators: true }
        );
        res.status(200).json(updatedTask);
    } catch (err) {
        res.status(500).json({ message: 'Error updating task', error: err.message });
    }
};

// Delete task
exports.deleteTask = async (req, res) => {
    try {
        if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
            return res.status(404).json({ message: 'Task not found' });
        }
        const deletedTask = await Task.findByIdAndDelete(req.params.id);
        if (!deletedTask) {
            return res.status(404).json({ message: 'Task not found' });
        }
        res.status(200).json({ message: 'Task deleted successfully' });
    } catch (err) {
        res.status(500).json({ message: 'Error deleting task', error: err.message });
    }
};
