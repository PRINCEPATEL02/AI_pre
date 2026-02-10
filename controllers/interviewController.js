const InterviewSession = require('../models/InterviewSession');
const Resume = require('../models/Resume');
const { generateQuestionsAI, evaluateAnswerAI } = require('../utils/aiService');

exports.startSession = async (req, res) => {
    try {
        const { resumeId } = req.body;

        if (!resumeId) {
            return res.status(400).json({ error: 'Resume ID is required' });
        }

        const resume = await Resume.findById(resumeId);

        if (!resume) {
            return res.status(404).json({ error: 'Resume not found' });
        }

        // Generate Questions based on Resume Data
        // Pass empty object fallback if data is missing
        const questions = await generateQuestionsAI(resume.structuredData || { skills: [], projects: [] });

        if (!questions || questions.length === 0) {
            return res.status(500).json({ error: 'AI failed to generate questions. Please try again.' });
        }

        const newSession = new InterviewSession({
            resumeId: resume._id,
            questions: questions
        });

        await newSession.save();

        res.status(201).json({
            sessionId: newSession._id,
            questions: newSession.questions
        });

    } catch (error) {
        console.error('Start Session Error:', error);
        res.status(500).json({ error: 'Failed to start interview session. Server error.' });
    }
};

exports.getSession = async (req, res) => {
    try {
        const session = await InterviewSession.findById(req.params.id);
        if (!session) return res.status(404).json({ error: 'Session not found' });
        res.json(session);
    } catch (error) {
        console.error("Get Session Error:", error);
        if (error.kind === 'ObjectId') {
            return res.status(400).json({ error: 'Invalid Session ID' });
        }
        res.status(500).json({ error: 'Server error' });
    }
};

exports.submitAnswer = async (req, res) => {
    try {
        const { sessionId, questionId, studentAnswer } = req.body;

        if (!sessionId || !questionId) {
            return res.status(400).json({ error: 'Session ID and Question ID are required' });
        }

        const session = await InterviewSession.findById(sessionId);
        if (!session) return res.status(404).json({ error: 'Session not found' });

        const question = session.questions.id(questionId);
        if (!question) return res.status(404).json({ error: 'Question not found in this session' });

        // If simple whitespace, don't waste AI tokens
        if (!studentAnswer || !studentAnswer.trim()) {
            return res.status(400).json({ error: 'Answer cannot be empty' });
        }

        // Evaluate Answer
        const evaluation = await evaluateAnswerAI(question.question, studentAnswer);

        question.studentAnswer = studentAnswer;
        question.evaluation = evaluation;

        await session.save();

        res.json({
            message: 'Answer submitted successfully',
            evaluation: evaluation
        });

    } catch (error) {
        console.error('Submit Answer Error:', error);
        res.status(500).json({ error: 'Failed to submit answer' });
    }
};
