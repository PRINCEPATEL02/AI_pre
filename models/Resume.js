const mongoose = require('mongoose');

const ResumeSchema = new mongoose.Schema({
    originalName: String,
    filePath: String,
    uploadDate: { type: Date, default: Date.now },
    parsedText: String,
    structuredData: {
        skills: [String],
        projects: [String],
        experience: [String],
        education: [String],
        summary: String
    },
    status: { type: String, default: 'processed' }
});

module.exports = mongoose.model('Resume', ResumeSchema);
