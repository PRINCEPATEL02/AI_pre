const express = require('express');
const router = express.Router();
const upload = require('../middleware/upload');
const resumeController = require('../controllers/resumeController');
const interviewController = require('../controllers/interviewController');
const analyticsController = require('../controllers/analyticsController');

// Resume Routes
router.post('/upload', upload.single('resume'), resumeController.uploadResume);
router.get('/resume/:id', resumeController.getResume);

// Interview Routes
router.post('/interview/start', interviewController.startSession);
router.get('/interview/:id', interviewController.getSession);
router.post('/interview/answer', interviewController.submitAnswer);

// Analytics Routes
router.post('/analytics/heartbeat', analyticsController.trackUser);

module.exports = router;
