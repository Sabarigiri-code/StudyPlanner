const mongoose = require('mongoose');

const taskSchema = new mongoose.Schema({
    title: {
        type: String,
        required: [true, 'Task title is required'],
        trim: true
    },
    subject: {
        type: String,
        default: 'General',
        trim: true
    },
    date: {
        type: String,
        default: () => new Date().toISOString().slice(0, 10)
    },
    dueTime: {
        type: String,
        default: '',
        trim: true
    },
    dueAt: {
        type: Date,
        default: null
    },
    reminderEnabled: {
        type: Boolean,
        default: true
    },
    emailRemindedAt: {
        type: Date,
        default: null
    },
    callRemindedAt: {
        type: Date,
        default: null
    },
    priority: {
        type: String,
        enum: ['High', 'Medium', 'Low'],
        default: 'Medium'
    },
    status: {
        type: String,
        enum: ['queued', 'motion', 'done'],
        default: 'queued'
    },
    type: {
        type: String,
        default: 'Revision',
        trim: true
    },
    notes: {
        type: String,
        default: '',
        trim: true
    },
    completed: {
        type: Boolean,
        default: false
    },
    createdAt: {
        type: Date,
        default: Date.now
    }
});

module.exports = mongoose.model('Task', taskSchema);
