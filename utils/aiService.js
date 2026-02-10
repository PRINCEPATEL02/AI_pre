// This service handles interactions with OpenAI API.
// It falls back to simulation mode if the API keys are missing.

const dotenv = require('dotenv');
const OpenAI = require('openai');

dotenv.config();

// Initialize OpenAI
const openai = new OpenAI({
    apiKey: process.env.OPENAI_API_KEY || 'dummy-key',
    dangerouslyAllowBrowser: false
});

const isUsingRealAI = !!process.env.OPENAI_API_KEY && process.env.OPENAI_API_KEY !== 'dummy-key';

// --- Helpers ---
const cleanJSON = (text) => {
    // Remove markdown code blocks if present
    const clean = text.replace(/```json/g, '').replace(/```/g, '').trim();
    try {
        return JSON.parse(clean);
    } catch (e) {
        console.error("JSON Parse Error on text:", text);
        return null;
    }
};

const simulateDelay = () => new Promise(resolve => setTimeout(resolve, 1500));

// --- Mock Generation Helpers ---
const getMockSkills = (text) => {
    const commonSkills = ['React', 'Node.js', 'Express', 'MongoDB', 'Python', 'Java', 'JavaScript', 'HTML', 'CSS', 'AWS', 'Docker', 'Kubernetes', 'SQL', 'Git'];
    return commonSkills.filter(skill => text.toLowerCase().includes(skill.toLowerCase()));
};

const mockParseResume = (text) => {
    const skills = getMockSkills(text);
    return {
        skills: skills.length > 0 ? skills : ['General Programming', 'Problem Solving'],
        projects: ['Portfolio Website', 'E-commerce App', 'Task Manager'],
        experience: ['Software Engineering Intern', 'Freelance Developer'],
        education: ['B.S. Computer Science'],
        summary: "Candidate is a motivated developer with experience in full-stack web technologies. " + text.substring(0, 100) + "..."
    };
};

const mockGenerateQuestions = (resumeData) => {
    const skills = resumeData.skills.slice(0, 3).join(', ');
    return [
        {
            question: `I see you have experience with ${skills || 'technologies'}. Can you describe a challenging bug you encountered in a recent project and how you solved it?`,
            type: 'technical',
            idealAnswer: "The candidate should describe the context (Situation), the specific bug (Task), the steps taken to debug and fix it (Action), and the final outcome (Result). Look for systematic debugging approaches."
        },
        {
            question: "Describe a time when you had to learn a new technology quickly. What was your approach?",
            type: 'behavioral',
            idealAnswer: "I broke down the learning process by reading documentation, building a small proof-of-concept, and then applying it to the main project. I engaged with the community/forums when stuck."
        },
        {
            question: "How do you handle disagreement with a team member regarding a technical decision?",
            type: 'behavioral',
            idealAnswer: "I focus on the data and the project goals, not personal opinions. I would set up a time to discuss pros and cons, potentially prototype both solutions, and align on what's best for the user/system."
        },
        {
            question: `In your project "${resumeData.projects[0] || 'Project A'}", what was the most difficult architectural decision you had to make?`,
            type: 'technical',
            idealAnswer: "Focus on trade-offs (e.g., SQL vs NoSQL, Monolith vs Microservices). The candidate should justify their choice based on requirements like scalability, consistency, or speed of development."
        },
        {
            question: "Where do you see yourself in 5 years in terms of technical growth?",
            type: 'hr',
            idealAnswer: "I aim to have mastered [Specific Skill] and potentially taken on a tech lead role, causing positive impact on engineering culture."
        }
    ];
};

const mockEvaluateAnswer = () => ({
    score: Math.floor(Math.random() * 3) + 6, // 6 to 8 score
    strengths: ["Clear communication", "Relevant examples used"],
    weaknesses: ["Could be more specific about technical details", "Answer was slightly brief"],
    feedback: "This is a solid answer. You followed the STAR method well, but try to quantify the impact of your actions (e.g., 'improved performance by 20%')."
});


// --- Real AI Functions ---

const parseResumeAI = async (text) => {
    if (!isUsingRealAI) {
        console.log("⚠️ Using Mock AI for Assume Parsing (No API Key)");
        await simulateDelay();
        return mockParseResume(text);
    }

    try {
        const response = await openai.chat.completions.create({
            model: "gpt-3.5-turbo-1106",
            messages: [
                { role: "system", content: "You are an expert technical recruiter." },
                { role: "user", content: `Extract structured data from this resume text. Return a valid JSON object with detailed arrays for: 'skills', 'projects', 'experience', 'education', and a string 'summary'. \n\nResume Text:\n${text.substring(0, 3500)}` }
            ],
            response_format: { type: "json_object" },
            temperature: 0.2
        });

        const data = cleanJSON(response.choices[0].message.content);
        return data || mockParseResume(text);
    } catch (error) {
        console.error("AI Parse Error:", error);
        return mockParseResume(text);
    }
};

const generateQuestionsAI = async (resumeData) => {
    if (!isUsingRealAI) {
        console.log("⚠️ Using Mock AI for Question Generation");
        await simulateDelay();
        return mockGenerateQuestions(resumeData);
    }

    try {
        const prompt = `
        You are a senior AI interviewer and system validator.

        INPUT DATA (JSON):
        ${JSON.stringify(resumeData)}

        TASK 1: RESUME UNDERSTANDING
        - Analyze skills and projects.
        - Identify core technical areas.
        - Determine interview difficulty suitable for a fresher.

        TASK 2: INTERVIEW QUESTION GENERATION
        Generate:
        - 6 technical questions (skills + projects)
        - 3 HR / behavioral questions (resume-based)
        Rules:
        - Questions must directly map to the resume.
        - No generic or unrelated questions.
        - Follow real interview tone.

        TASK 3: IDEAL ANSWER GENERATION
        For each question:
        - Generate ONE ideal answer.
        - Answer must sound like a final-year IT student.
        - Max length: 80–120 words.
        - Use practical explanation.
        - Avoid definitions and theory dumps.

        OUTPUT FORMAT (STRICT JSON):
        Return a JSON object with a key 'questions' containing an array of 9 objects.
        Each object must have:
        { 
            "question": "...", 
            "type": "technical|behavioral|hr", 
            "idealAnswer": "..." 
        }
        `;

        const response = await openai.chat.completions.create({
            model: "gpt-3.5-turbo-1106",
            messages: [
                { role: "system", content: "You are a senior AI interviewer and system validator." },
                { role: "user", content: prompt }
            ],
            response_format: { type: "json_object" },
            temperature: 0.7
        });

        const data = cleanJSON(response.choices[0].message.content);
        return data?.questions || mockGenerateQuestions(resumeData);
    } catch (error) {
        console.error("AI Question Gen Error:", error);
        return mockGenerateQuestions(resumeData);
    }
};

const evaluateAnswerAI = async (question, studentAnswer) => {
    if (!isUsingRealAI) {
        console.log("⚠️ Using Mock AI for Evaluation");
        await simulateDelay();
        return mockEvaluateAnswer();
    }

    try {
        const prompt = `
        You are a senior AI interviewer and system validator.

        Question: "${question}"
        Candidate Answer: "${studentAnswer}"

        TASK 4: SELF-TEST EVALUATION
        Evaluate answers using the following rubric:
        - Concept correctness: 40%
        - Completeness: 25%
        - Clarity: 20%
        - Confidence: 15%

        Output Rules:
        - Score out of 10 based on the rubric.
        - Strength (1-2 points).
        - Weakness (1-2 points).
        - One improvement suggestion.

        OUTPUT FORMAT (STRICT JSON):
        Return a JSON object with these exact keys to match the system interface:
        {
            "score": (integer 1-10),
            "strengths": ["strength 1", "strength 2"], 
            "weaknesses": ["weakness 1", "weakness 2"],
            "feedback": "One improvement suggestion."
        }
        `;

        const response = await openai.chat.completions.create({
            model: "gpt-3.5-turbo-1106",
            messages: [
                { role: "system", content: "You are a senior AI interviewer and system validator." },
                { role: "user", content: prompt }
            ],
            response_format: { type: "json_object" },
            temperature: 0.3
        });

        const data = cleanJSON(response.choices[0].message.content);
        return data || mockEvaluateAnswer();
    } catch (error) {
        console.error("AI Evaluation Error:", error);
        return mockEvaluateAnswer();
    }
};

module.exports = {
    parseResumeAI,
    generateQuestionsAI,
    evaluateAnswerAI
};
