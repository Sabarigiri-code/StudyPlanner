const mongoose = require('mongoose');

const reminderSettingsSchema = new mongoose.Schema({
    key: {
        type: String,
        default: 'default',
        unique: true
    },
    userName: {
        type: String,
        default: 'Sabari',
        trim: true
    },
    email: {
        type: String,
        default: '',
        trim: true
    },
    phone: {
        type: String,
        default: '',
        trim: true
    },
    emailEnabled: {
        type: Boolean,
        default: true
    },
    callEnabled: {
        type: Boolean,
        default: true
    },
    callProvider: {
        type: String,
        enum: ['auto', 'callmebot', 'twilio', 'browser'],
        default: 'auto'
    },
    telegramUser: {
        type: String,
        default: '',
        trim: true
    },
    ntfyTopic: {
        type: String,
        default: '',
        trim: true
    },
    aiPersona: {
        type: String,
        enum: ['Friendly Coach', 'Strict Mentor', 'Calm Study Buddy'],
        default: 'Friendly Coach'
    },
    graceMinutes: {
        type: Number,
        default: 0,
        min: 0,
        max: 120
    },
    defaultCheckInTime: {
        type: String,
        default: '20:00',
        trim: true
    },
    markedDates: {
        type: [String],
        default: []
    },
    remindedMarkedDates: {
        type: [String],
        default: []
    },
    lastActivityDate: {
        type: String,
        default: ''
    },
    updatedAt: {
        type: Date,
        default: Date.now
    }
});

module.exports = mongoose.model('ReminderSettings', reminderSettingsSchema);
