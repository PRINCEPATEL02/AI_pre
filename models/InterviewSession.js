const mongoose = require('mongoose');

const QASchema = new mongoose.Schema({
    question: String,
    type: { type: String, enum: ['technical', 'hr', 'behavioral'] },
    studentAnswer: String,
    idealAnswer: String,
    evaluation: {
        score: Number,
        strengths: [String],
        weaknesses: [String],
        feedback: String
    }
});

const InterviewSessionSchema = new mongoose.Schema({
    resumeId: { type: mongoose.Schema.Types.ObjectId, ref: 'Resume' },
    questions: [QASchema],
    isSelfTest: { type: Boolean, default: false },
    createdAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('InterviewSession', InterviewSessionSchema);
