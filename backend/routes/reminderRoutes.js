const express = require('express');
const router = express.Router();
const reminderController = require('../controllers/reminderController');

router.get('/stream', reminderController.streamEvents);
router.get('/settings', reminderController.getSettings);
router.put('/settings', reminderController.updateSettings);
router.get('/logs', reminderController.getLogs);
router.delete('/logs', reminderController.clearLogs);
router.post('/test', reminderController.triggerTestReminder);
router.post('/ai-reply', reminderController.handleAiCallReply);
router.all('/twiml/:taskId', reminderController.serveTwiml);
router.post('/twiml/:taskId/respond', reminderController.handleTwimlRespond);

module.exports = router;
