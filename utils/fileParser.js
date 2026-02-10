const fs = require('fs');
const pdf = require('pdf-parse');
const mammoth = require('mammoth');
const path = require('path');

const parseResumeResult = async (filePath) => {
    const fileExtension = path.extname(filePath).toLowerCase();

    try {
        if (fileExtension === '.pdf') {
            const dataBuffer = fs.readFileSync(filePath);
            const data = await pdf(dataBuffer);
            return data.text;
        } else if (fileExtension === '.docx') {
            const result = await mammoth.extractRawText({ path: filePath });
            return result.value;
        } else if (fileExtension === '.txt') {
            return fs.readFileSync(filePath, 'utf8');
        } else {
            return "Unsupported file format. Please upload PDF or DOCX.";
        }
    } catch (error) {
        console.error("Error parsing file:", error);
        throw new Error("Failed to parse resume file.");
    }
};

module.exports = { parseResumeResult };
