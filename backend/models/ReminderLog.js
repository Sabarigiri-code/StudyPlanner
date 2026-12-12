const mongoose = require('mongoose');

const reminderLogSchema = new mongoose.Schema({
    taskId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Task',
        default: null
    },
    taskTitle: {
        type: String,
        required: true,
        trim: true
    },
    subject: {
        type: String,
        default: 'General',
        trim: true
    },
    channel: {
        type: String,
        enum: ['email', 'ai_call', 'push'],
        required: true
    },
    recipient: {
        type: String,
        default: 'Not configured'
    },
    status: {
        type: String,
        enum: ['sent', 'simulated', 'failed'],
        default: 'simulated'
    },
    provider: {
        type: String,
        default: 'Local Simulation'
    },
    message: {
        type: String,
        required: true
    },
    userReply: {
        type: String,
        default: ''
    },
    aiFollowUp: {
        type: String,
        default: ''
    },
    triggeredAt: {
        type: Date,
        default: Date.now
    }
});

module.exports = mongoose.model('ReminderLog', reminderLogSchema);
