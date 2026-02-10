const Resume = require('../models/Resume');
const { parseResumeResult } = require('../utils/fileParser');
const { parseResumeAI } = require('../utils/aiService');
const fs = require('fs');

exports.uploadResume = async (req, res) => {
    try {
        if (!req.file) {
            return res.status(400).json({ error: 'No file uploaded' });
        }

        const filePath = req.file.path;

        // 1. Parse Text from File
        let rawText = "";
        try {
            rawText = await parseResumeResult(filePath);
        } catch (parseError) {
            console.error("Parse Error:", parseError);
            // Instead of failing hard, use a placeholder so the user can proceed
            rawText = "Could not automatically extract text. The interview will focus on general software engineering principles.";
        }

        // 2. Analyze Text with AI (Mock/Real)
        let structuredData = {};
        try {
            structuredData = await parseResumeAI(rawText);
        } catch (aiError) {
            console.error("AI Analysis Error:", aiError);
            // Fallback to basic structure if AI fails
            structuredData = { summary: rawText.substring(0, 500) };
        }

        // 3. Save to DB
        // We choose NOT to delete the file immediately so we can serve it later if needed,
        // or we can use an S3 bucket in a real app. For local dev, we keep it.
        // However, if strict cleanup is desired:
        // fs.unlinkSync(filePath); 

        const newResume = new Resume({
            originalName: req.file.originalname,
            filePath: filePath, // Storing local path
            parsedText: rawText,
            structuredData: structuredData
        });

        await newResume.save();

        res.status(201).json({
            message: 'Resume uploaded and processed successfully',
            resumeId: newResume._id,
            data: structuredData
        });

    } catch (error) {
        console.error('Upload Error:', error);
        // Cleanup if critical error
        if (req.file && req.file.path && fs.existsSync(req.file.path)) {
            // fs.unlinkSync(req.file.path); // Optional: delete on error?
        }
        res.status(500).json({ error: 'Failed to process resume', details: error.message });
    }
};

exports.getResume = async (req, res) => {
    try {
        const resume = await Resume.findById(req.params.id);
        if (!resume) return res.status(404).json({ error: 'Resume not found' });
        res.json(resume);
    } catch (error) {
        res.status(500).json({ error: 'Server error' });
    }
};
