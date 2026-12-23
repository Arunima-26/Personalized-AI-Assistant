
const { generateAnswer } = require("../config/ollama");

// Instructions for each academic class
function getClassInstructions(academicLevel) {
    const level = String(academicLevel || "Beginner").trim().toLowerCase();

    const match = level.match(/(?:^|\D)(10|[1-9])(?:\D|$)/);
    const classNumber = match ? Number(match[1]) : null;

    if (!classNumber || classNumber < 1 || classNumber > 10) {
        return "Use beginner-friendly language and simple examples.";
    }

    const instructions = {
        1: "Use very simple words, short questions and familiar everyday examples.",
        2: "Use simple words, short questions and easy daily-life examples.",
        3: "Use easy language, basic concepts and simple examples.",
        4: "Use clear language, basic definitions and practical examples.",
        5: "Use slightly detailed questions, important facts and simple explanations.",
        6: "Test understanding of concepts, definitions and basic applications.",
        7: "Use structured questions covering concepts, examples and applications.",
        8: "Include conceptual questions and practical applications with clear wording.",
        9: "Include concept-based questions, important definitions and logical applications.",
        10: "Include school-exam-level conceptual questions, definitions and applications."
    };

    return instructions[classNumber];
}

// Extract the first complete JSON object from AI response
function parseQuizResponse(aiResponse) {
    const cleaned = String(aiResponse || "")
        .replace(/```json/gi, "")
        .replace(/```/g, "")
        .trim();

    const start = cleaned.indexOf("{");

    if (start === -1) {
        throw new Error("AI did not return a JSON object.");
    }

    // Find the matching closing brace while ignoring braces inside strings
    let depth = 0;
    let insideString = false;
    let escaped = false;
    let end = -1;

    for (let i = start; i < cleaned.length; i++) {
        const char = cleaned[i];

        if (insideString) {
            if (escaped) {
                escaped = false;
            } else if (char === "\\") {
                escaped = true;
            } else if (char === '"') {
                insideString = false;
            }

            continue;
        }

        if (char === '"') {
            insideString = true;
        } else if (char === "{") {
            depth++;
        } else if (char === "}") {
            depth--;

            if (depth === 0) {
                end = i;
                break;
            }
        }
    }

    if (end === -1) {
        throw new Error("AI returned incomplete JSON.");
    }

    const jsonText = cleaned.substring(start, end + 1);

    try {
        return JSON.parse(jsonText);
    } catch (error) {
        throw new Error(`Invalid JSON returned by AI: ${error.message}`);
    }
}

// Validate generated questions
function validateQuiz(quiz, count) {
    if (
        !quiz ||
        !Array.isArray(quiz.questions) ||
        quiz.questions.length !== count
    ) {
        throw new Error("Incorrect number of questions returned.");
    }

    for (const question of quiz.questions) {
        if (
            typeof question.question !== "string" ||
            !question.question.trim() ||
            !question.options ||
            typeof question.options !== "object" ||
            !["A", "B", "C", "D"].every(
                option =>
                    typeof question.options[option] === "string" &&
                    question.options[option].trim()
            ) ||
            !["A", "B", "C", "D"].includes(question.correctAnswer) ||
            typeof question.explanation !== "string" ||
            !question.explanation.trim()
        ) {
            throw new Error("AI returned an invalid quiz question.");
        }
    }

    return quiz;
}

async function generateQuiz(req, res) {
    try {
        const {
            subject,
            topic,
            academic_level,
            numberOfQuestions
        } = req.body;

        if (!subject || !topic) {
            return res.status(400).json({
                success: false,
                message: "Subject and topic are required."
            });
        }

        const classLevel = academic_level || "Beginner";
        const normalizedLevel = String(classLevel).trim().toLowerCase();

        const classMatch = normalizedLevel.match(/(?:^|\D)(10|[1-9])(?:\D|$)/);

        if (
            normalizedLevel !== "beginner" &&
            (!classMatch ||
                Number(classMatch[1]) < 1 ||
                Number(classMatch[1]) > 10)
        ) {
            return res.status(400).json({
                success: false,
                message: "Please select a valid class from Class 1 to Class 10."
            });
        }

        const requestedCount = Number(numberOfQuestions) || 5;

        const count = Math.min(
            Math.max(requestedCount, 1),
            10
        );

        const classInstructions = getClassInstructions(classLevel);

        const prompt = `
You are an expert academic quiz generator for the Personalized AI Learning Assistant.

Create exactly ${count} multiple-choice questions.

STUDENT INFORMATION:
Class: ${classLevel}
Subject: ${subject}
Topic: ${topic}

CLASS-SPECIFIC INSTRUCTIONS:
${classInstructions}

RULES:
1. Create exactly ${count} questions.
2. Every question must have exactly four options.
3. Use option labels A, B, C and D.
4. Only one option must be correct.
5. Match the student's academic level.
6. Use clear and understandable language.
7. Include a short explanation for every answer.
8. Do not repeat questions.
9. Ensure all answers are factually correct.
10. Make sure correctAnswer contains only A, B, C or D.

JSON FORMAT:
Return one valid JSON object with this exact structure:

{
  "questions": [
    {
      "question": "Question text",
      "options": {
        "A": "First option",
        "B": "Second option",
        "C": "Third option",
        "D": "Fourth option"
      },
      "correctAnswer": "A",
      "explanation": "Simple explanation"
    }
  ]
}

Return only JSON. Do not include Markdown, code fences, comments or additional text.
`;

        let quiz = null;
        let lastError = null;

        // Try generating the quiz twice if the first response is invalid
        for (let attempt = 1; attempt <= 2; attempt++) {
            try {
                let currentPrompt = prompt;

                if (attempt === 2) {
                    currentPrompt += `

IMPORTANT: Your previous response was invalid or incomplete.
Generate the entire quiz again.
Return exactly ${count} questions.
Check every question, option, correct answer and explanation.
Return one complete valid JSON object only.`;
                }

                // Request JSON mode from Ollama
                const aiResponse = await generateAnswer(currentPrompt, {
                    format: "json"
                });

                quiz = validateQuiz(
                    parseQuizResponse(aiResponse),
                    count
                );

                console.log(`Quiz generated successfully on attempt ${attempt}.`);

                break;

            } catch (error) {
                lastError = error;

                console.error(
                    `Quiz attempt ${attempt} failed:`,
                    error.message
                );
            }
        }

        if (!quiz) {
            throw lastError || new Error("Quiz generation failed.");
        }

        return res.json({
            success: true,
            subject,
            topic,
            academic_level: classLevel,
            questions: quiz.questions
        });

    } catch (error) {
        console.error("Quiz Generation Error:", error.message);

        return res.status(500).json({
            success: false,
            message: "Unable to generate quiz. Please try again."
        });
    }
}

module.exports = { generateQuiz };
