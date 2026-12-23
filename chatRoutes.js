
const express = require("express");
const router = express.Router();

const { generateAnswer } = require("../config/ollama");
const auth = require("../middleware/auth");
const { retrieveRelevantChunks } = require("../rag");

// Instructions according to the student's class
function getClassInstructions(academicLevel) {
    const level = String(academicLevel || "")
        .toLowerCase()
        .replace(/\s+/g, "");

    const classNumber = level.match(/10|[1-9]/)?.[0];

    const instructions = {
        "1": "Explain using very simple words, very short sentences and familiar everyday examples.",
        "2": "Use simple words, short sentences and easy daily-life examples.",
        "3": "Use easy language, step-by-step explanations and simple examples.",
        "4": "Use simple but slightly detailed explanations, examples and important points.",
        "5": "Give clear explanations with practical examples and step-by-step guidance.",
        "6": "Use school-level language, explain concepts clearly and include relevant examples.",
        "7": "Give structured explanations with definitions, examples and important points.",
        "8": "Provide detailed school-level explanations, examples and step-by-step reasoning.",
        "9": "Give detailed explanations with correct terminology, examples and important concepts.",
        "10": "Give thorough Class 10-level explanations, important definitions, examples and exam-relevant points."
    };

    return instructions[classNumber] ||
        "Explain in beginner-friendly language with clear examples.";
}

router.post("/ask", auth, async (req, res) => {
    try {
        const {
            question,
            subject,
            academic_level,
            learning_preference
        } = req.body;

        if (!question || !question.trim()) {
            return res.status(400).json({
                success: false,
                message: "Please enter a question."
            });
        }

        const studentClass = academic_level || "Beginner";
        const studentSubject = subject || "General";
        const learningStyle =
            learning_preference || "Simple explanations";

        const classInstructions =
            getClassInstructions(studentClass);

        // Retrieve this student's uploaded notes
        const relevantChunks = await retrieveRelevantChunks(
            req.student.id,
            question.trim(),
            3
        );

        const notesContext = relevantChunks.length
            ? relevantChunks.join("\n\n")
            : "No relevant uploaded notes were found.";

        const prompt = `
You are LearnPath, a friendly and patient AI learning assistant.

STUDENT INFORMATION:
Academic Level: ${studentClass}
Subject: ${studentSubject}
Learning Preference: ${learningStyle}

CLASS-BASED INSTRUCTIONS:
${classInstructions}

UPLOADED STUDY NOTES:
${notesContext}

LEARNING INSTRUCTIONS:
1. Explain using language suitable for the student's class.
2. Use simple and understandable words.
3. Give real-life examples wherever useful.
4. Explain difficult words in simple language.
5. Break complicated topics into small steps.
6. Use headings and bullet points when helpful.
7. Be encouraging and supportive.
8. Adapt explanations to the student's learning preference.
9. Use uploaded notes when relevant.
10. Do not claim that information is in the notes if it is not.
11. If the notes do not contain the answer, use general knowledge and mention that the notes did not cover it.
12. If unsure, say so instead of inventing facts.

STUDENT QUESTION:
${question.trim()}

Give a personalized answer:
`;

        const answer = await generateAnswer(prompt);

        return res.json({
            success: true,
            question: question.trim(),
            subject: studentSubject,
            academic_level: studentClass,
            answer,
            notes_used: relevantChunks.length > 0
        });

    } catch (error) {
        console.error("Chat Route Error:", error.message);

        return res.status(500).json({
            success: false,
            message: "Unable to generate an answer. Please try again."
        });
    }
});

module.exports = router;
